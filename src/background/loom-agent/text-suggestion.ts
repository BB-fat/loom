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
  tap,
} from "rxjs";
import { BehaviorObservable } from ".";
import type Behavior from "@/lib/behavior";
import OpenAI from "openai";
import { llmApiConfig, llmModel } from "@/lib/storage";
import { sendMessage } from "@/lib/message";
import Suggestion from "@/lib/suggestion";
import uuid from "@/lib/uuid";
import Prompt from "./prompt";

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
          const tabId = message.sender.tab?.id ?? 0;
          if (behavior.type === "caret-lost" || !tabId) {
            return EMPTY;
          }
          return requestSuggestion$(behavior).pipe(
            filter((text) => Boolean(text) && text !== "NULL"),
            tap((text) => sendSuggestion(text, tabId)),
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
  console.log("[loom] suggestion:", suggestion);
  const s: Suggestion = {
    id: uuid(),
    type: "text-suggestion",
    data: suggestion,
  };
  sendMessage("dispatchSuggestion", s, tabId);
}

function buildPromptFromBehavior(behavior: Behavior): string {
  return new Prompt().inputValue(behavior.data?.inputValue ?? "").generate();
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

// 将一次建议请求封装为可取消的 Observable<string>
function requestSuggestion$(behavior: Behavior) {
  return defer(() => {
    const controller = new AbortController();

    const promise = (async () => {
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

      return getResponseText(response);
    })();

    return from(promise).pipe(finalize(() => controller.abort()));
  });
}
