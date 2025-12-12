import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import type { BrowserContext, Suggestion, SuggestionSchema } from "@loom/shared";
import { limitBrowserContext } from "@loom/shared";
import { promptTemplate } from "./prompt.ts";
import Handlebars from "npm:handlebars";
import { MODEL_NAME, requestLLM$ } from "./llm.ts";
import { firstValueFrom, fromEvent, takeUntil } from "npm:rxjs";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { preprocessBrowserContext } from "./preprocess.ts";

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

    // 4) 验证用户账户状态
    const { data: userProfile, error: profileError } = await supabase
      .from("user_profiles")
      .select("status")
      .eq("user_id", user.id)
      .single();

    if (profileError) {
      console.warn("[generate-suggestion] failed to fetch user profile:", profileError.message);
      return new Response("Internal Server Error", { status: 500 });
    }

    if (!userProfile || userProfile.status !== "active") {
      console.warn(`[generate-suggestion] user ${user.id} status is ${userProfile?.status}, not active`);
      return new Response("Forbidden", { status: 403 });
    }

    const body = await req.json();
    let { browserContext }: { browserContext: BrowserContext } = body;

    // 限制 BrowserContext 中各个字段的大小，防止数据过大
    // 这是一个双重保护，即使 client 没有限制也能在 server 端限制
    browserContext = limitBrowserContext(browserContext);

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

    // 预处理浏览器上下文，将一些复杂结构转换成自然语言
    const preprocessedBrowserContext = preprocessBrowserContext(browserContext);

    // 读取用户的身份提示词（如果已启用）
    let userIdentityContext: string | null = null;
    try {
      const { data: profile } = await supabase
        .from("user_profiles")
        .select("user_identity_enabled, user_identity_prompt")
        .eq("user_id", user.id)
        .single();

      if (profile?.user_identity_enabled && profile?.user_identity_prompt) {
        userIdentityContext = profile.user_identity_prompt;
        console.log(
          `[generate-suggestion][ctx:${contextId}] using user identity context`,
        );
      }
    } catch (err) {
      console.warn(
        `[generate-suggestion][ctx:${contextId}] failed to read user identity context:`,
        err,
      );
    }

    // 使用 Handlebars 渲染 Prompt
    const renderedPrompt = compilePrompt({
      ...preprocessedBrowserContext,
      userIdentityContext,
    });

    console.log(
      `[generate-suggestion][ctx:${contextId}] prompt length=${renderedPrompt.length}`,
    );

    // 请求 LLM 获取预测文本，使用 RxJS takeUntil 结合 req.signal 支持 abort
    const abort$ = fromEvent(req.signal, "abort");
    let text = "";
    let tokensConsumed = 0;
    try {
      const response = await firstValueFrom(
        requestLLM$(renderedPrompt).pipe(takeUntil(abort$)),
      );
      text = String(response?.text ?? "").trim();
      tokensConsumed = response?.tokens_consumed ?? 0;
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
      `[generate-suggestion][ctx:${contextId}] llm response length=${text.length} tokens=${tokensConsumed}`,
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

    // 这里先将 suggestion 入库，靠数据库生成 id
    const {data, error} = await supabase.from("suggestions").insert([<SuggestionSchema>{
      user_id: user.id,
      type: "text-suggestion",
      status: "created",
      tokens_consumed: tokensConsumed,
      model_used: MODEL_NAME,
      generation_duration_ms: Date.now() - startAt,
    }]).select();

    if (error) {
      console.error(`[generate-suggestion][ctx:${contextId}] failed to insert suggestion: ${error.message}`);
      return new Response(JSON.stringify({ suggestions: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    const suggestion: Suggestion<"text-suggestion"> = {
      id: data[0].id,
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
