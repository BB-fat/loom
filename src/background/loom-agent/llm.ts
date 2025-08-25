import { defer, from, finalize } from "rxjs";
import OpenAI from "openai";
import { llmApiConfig, llmModel } from "@/lib/storage";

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

// 基于 Prompt 字符串请求大模型，返回可取消的 Observable<string>
export function requestLLM$(prompt: string) {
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

      const response = await client.chat.completions.create(
        {
          model,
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

      return getResponseText(response);
    })();

    return from(promise).pipe(finalize(() => controller.abort()));
  });
}
