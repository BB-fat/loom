import {
  debounceTime,
  EMPTY,
  filter,
  from,
  defer,
  catchError,
  finalize,
  timeout,
  switchMap,
} from "rxjs";
import { BehaviorObservable } from ".";
import type Behavior from "@/lib/behavior";
import OpenAI from "openai";
import { llmApiConfig, llmModel } from "@/lib/storage";
import { sendMessage } from "@/lib/message";
import Suggestion from "@/lib/suggestion";
import uuid from "@/lib/uuid";

export default class TextSuggestion {
  constructor(behaviorObservable: BehaviorObservable) {
    behaviorObservable
      .pipe(
        filter(
          (message) =>
            message.data.type === "caret-event" ||
            message.data.type === "caret-lost",
        ),
        debounceTime(500),
        switchMap((message) => {
          console.log("[loom] message", message);
          const behavior = message.data;
          if (behavior.type === "caret-lost") {
            return EMPTY;
          }
          // 请求大模型（可被 switchMap 取消）
          return defer(() => {
            const controller = new AbortController();

            const request$ = from(
              (async () => {
                const [config, model] = await Promise.all([
                  llmApiConfig.getValue(),
                  llmModel.getValue(),
                ]);

                if (!config?.apiKey || !config?.baseUrl || !model) {
                  console.error("LLM config or model missing");
                  throw new Error("LLM config or model missing");
                }

                const client = new OpenAI({
                  apiKey: config.apiKey,
                  baseURL: config.baseUrl,
                  dangerouslyAllowBrowser: true,
                });

                const prompt = buildPromptFromBehavior(behavior);

                console.log("[loom] prompt", prompt);

                const response = await client.chat.completions.create(
                  {
                    model,
                    messages: [
                      {
                        role: "user",
                        content: prompt ?? "",
                      },
                    ],
                  },
                  { signal: controller.signal },
                );

                const text = getResponseText(response);
                console.log("[loom] suggestion:", text);
                if (text === "NULL") {
                  return EMPTY;
                }

                sendSuggestion(text, message.sender.tab?.id ?? 0);
                // 可在此把结果通过消息或存储传给前端
                // 例如：console.log("LLM suggestion:", text);
                return text;
              })(),
            ).pipe(finalize(() => controller.abort()));

            return request$;
          }).pipe(
            timeout(15000),
            catchError((_err) => {
              // 忽略取消与配置缺失等错误，避免中断主流
              // console.warn("LLM request error:", err);
              return EMPTY;
            }),
          );
        }),
      )
      .subscribe();
  }
}

function sendSuggestion(suggestion: string, tabId: number) {
  const s: Suggestion = {
    id: uuid(),
    type: "text-suggestion",
    data: suggestion,
  };
  sendMessage("dispatchSuggestion", s, tabId);
}

function buildPromptFromBehavior(behavior: Behavior): string {
  return `## 设定
你是一个浏览器内的智能助手，你需要根据提供的上下文，理解用户的意图，并输出用户接下来可能输出的文本。如果给出的信息不足以理解用户的意图，没有十足的把握给出准确的建议，就放弃建议，不要强行编造。始终给出**简短**且**准确**的建议。
## 输出格式
* 直接输出拼接在用户已有输入后面的文本。
* 如果你没有把握理解用户的目的，直接输出“NULL”。
## 上下文
前文：${behavior.data?.inputValue}`;
}

// 兼容 OpenAI Responses API 的多种返回形态，提取文本
function getResponseText(response: unknown): string {
  if (!response) return "";

  const isRecord = (v: unknown): v is Record<string, unknown> =>
    typeof v === "object" && v !== null;

  if (isRecord(response)) {
    // 兼容 Chat Completions API 返回结构
    const choices = response["choices"];
    if (Array.isArray(choices) && choices.length > 0 && isRecord(choices[0])) {
      const firstChoice = choices[0];
      const message = firstChoice["message"];
      if (isRecord(message) && typeof message["content"] === "string") {
        return String(message["content"]);
      }
      const text = firstChoice["text"];
      if (typeof text === "string") {
        return text;
      }
    }

    // 兼容 Responses API 返回结构
    const outputText = response["output_text"];
    if (typeof outputText === "string") return outputText;

    const output = response["output"];
    if (Array.isArray(output) && output.length > 0 && isRecord(output[0])) {
      const content = output[0]["content"];
      if (
        Array.isArray(content) &&
        content.length > 0 &&
        isRecord(content[0])
      ) {
        const first = content[0];
        const text = first["text"];
        if (isRecord(text) && typeof text["value"] === "string") {
          return String(text["value"]);
        }
        if (typeof first["input_text"] === "string") {
          return String(first["input_text"]);
        }
      }
    }
  }

  return "";
}
