import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import type { BrowserContext, Suggestion } from "@loom/shared";
import { promptTemplate } from "./prompt.ts";
import Handlebars from "npm:handlebars";
import { requestLLM$ } from "./llm.ts";
import { firstValueFrom } from "npm:rxjs";

console.log("🚀 ~ deno.ts ~ generate-suggestion");

const compilePrompt = Handlebars.compile(promptTemplate);

Deno.serve(async (req) => {
  try {
    const body = await req.json();
    const { browserContext }: { browserContext: BrowserContext } = body;

    const contextId = browserContext?.id;
    const startAt = Date.now();
    const beforeLen = browserContext?.cursorInfo?.beforeCursor?.length ?? 0;
    const selectedLen = browserContext?.cursorInfo?.selectedText?.length ?? 0;

    // 校验最小可用上下文
    const hasCurrentTab = Boolean(browserContext?.tabInfo?.currentTab);
    const ctx = browserContext?.cursorInfo;
    const hasContext = Boolean(ctx && (ctx.beforeCursor || ctx.selectedText));

    console.log(
      `[generate-suggestion][ctx:${contextId}] request`,
      {
        hasCurrentTab,
        hasContext,
        beforeLen,
        selectedLen,
        title: browserContext?.tabInfo?.currentTab?.title,
        url: browserContext?.tabInfo?.currentTab?.url,
      },
    );
    if (!hasCurrentTab || !hasContext) {
      console.warn(
        `[generate-suggestion][ctx:${contextId}] insufficient context hasCurrentTab=${hasCurrentTab} hasContext=${hasContext}`,
      );
      return new Response(JSON.stringify({ suggestions: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    // 使用 Handlebars 渲染 Prompt
    const renderedPrompt = compilePrompt({
      cursorInfo: browserContext.cursorInfo,
      tabInfo: browserContext.tabInfo,
    });

    console.log(
      `[generate-suggestion][ctx:${contextId}] prompt length=${renderedPrompt.length}`,
    );

    // 请求 LLM 获取预测文本
    const raw = (await firstValueFrom(requestLLM$(renderedPrompt)))?.trim();
    const text = (raw ?? "").trim();

    console.log(
      `[generate-suggestion][ctx:${contextId}] llm response length=${text.length}`,
    );

    // 统一处理 NULL / 空结果
    if (!text || text.toUpperCase() === "NULL") {
      console.log(
        `[generate-suggestion][ctx:${contextId}] no suggestion reason=${
          !text ? "empty" : "NULL"
        } durationMs=${Date.now() - startAt}`,
      );
      return new Response(JSON.stringify({ suggestions: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    const suggestion: Suggestion<"text-suggestion"> = {
      id: crypto.randomUUID(),
      type: "text-suggestion",
      data: text,
    };

    console.log(
      `[generate-suggestion][ctx:${contextId}] suggestion built id=${suggestion.id} length=${text.length}`,
    );

    return new Response(JSON.stringify({ suggestions: [suggestion] }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    const message = (error as Error)?.message ?? "unknown_error";
    console.error(`[generate-suggestion] request failed: ${message}`);
    return new Response(JSON.stringify({ error: (error as Error).message }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
});
