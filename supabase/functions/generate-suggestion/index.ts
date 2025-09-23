import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import type { BrowserContext, Suggestion } from "@loom/shared";
import { promptTemplate } from "./prompt.ts";
import Handlebars from "npm:handlebars";
import { requestLLM$ } from "./llm.ts";
import { firstValueFrom, fromEvent, takeUntil } from "npm:rxjs";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

console.log("🚀 ~ deno.ts ~ generate-suggestion");

const compilePrompt = Handlebars.compile(promptTemplate);

Deno.serve(async (req) => {
  try {
    // 1) 读取并校验 Authorization 头
    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) {
      console.warn("[generate-suggestion] missing or invalid Authorization header");
      return new Response("Unauthorized", { status: 401 });
    }

    // 2) 用请求头中的 Authorization 初始化 supabase 客户端
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    // 3) 验证 JWT 并拿到用户
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      console.warn("[generate-suggestion] JWT validation failed:", authError?.message);
      return new Response("Unauthorized", { status: 401 });
    }

    console.log(`[generate-suggestion] authenticated user: ${user.id}`);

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

    // 请求 LLM 获取预测文本，使用 RxJS takeUntil 结合 req.signal 支持 abort
    const abort$ = fromEvent(req.signal, "abort");
    let text = "";
    try {
      const raw = await firstValueFrom(
        requestLLM$(renderedPrompt).pipe(takeUntil(abort$)),
      );
      text = String(raw ?? "").trim();
    } catch (err) {
      const name = (err as Error)?.name ?? "";
      if (name === "EmptyError" || name === "AbortError") {
        console.log(
          `[generate-suggestion][ctx:${contextId}] client aborted durationMs=${Date.now() - startAt}`,
        );
        return new Response(null, { status: 499 });
      }
      throw err;
    }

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
