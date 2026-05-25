import { defer, from, finalize } from "npm:rxjs";
import OpenAI from "npm:openai";

const BASE_URL = "https://api.siliconflow.cn/v1";
export const MODEL_NAME = "deepseek-ai/DeepSeek-V4-Flash";
const API_SECRET = Deno.env.get("SILICONFLOW_API_SECRET");

// LLM 响应结果类型
export interface LLMResponse {
  text: string;
  tokens_consumed: number;
}

// 提取兼容多种 OpenAI 返回结构的文本内容
function getResponseText(response: unknown): string {
  if (!response) return "";

  const isRecord = (v: unknown): v is Record<string, unknown> =>
    typeof v === "object" && v !== null;

  if (isRecord(response)) {
    // Chat Completions API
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

    // Responses API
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

// 提取 tokens 使用量
function getTokensConsumed(response: unknown): number {
  if (!response) return 0;

  const isRecord = (v: unknown): v is Record<string, unknown> =>
    typeof v === "object" && v !== null;

  if (isRecord(response)) {
    const usage = response["usage"];
    if (isRecord(usage)) {
      const totalTokens = usage["total_tokens"];
      if (typeof totalTokens === "number") {
        return totalTokens;
      }
    }
  }

  return 0;
}

// 提取完整的响应数据
function getResponseData(response: unknown): LLMResponse {
  return {
    text: getResponseText(response),
    tokens_consumed: getTokensConsumed(response),
  };
}

// 基于 Prompt 字符串请求大模型，返回可取消的 Observable<LLMResponse>
export function requestLLM$(prompt: string) {
  return defer(() => {
    const controller = new AbortController();

    const promise = (async () => {
      if (!API_SECRET) {
        console.error("API_SECRET is missing");
        throw new Error("API_SECRET is missing");
      }

      const client = new OpenAI({
        apiKey: API_SECRET,
        baseURL: BASE_URL,
      });

      const response = await client.chat.completions.create(
        {
          model: MODEL_NAME,
          messages: [
            {
              role: "user",
              content: prompt ?? "",
            },
          ],
          temperature: 0,
        },
        { signal: controller.signal },
      );

      return getResponseData(response);
    })();

    return from(promise).pipe(finalize(() => controller.abort()));
  });
}
