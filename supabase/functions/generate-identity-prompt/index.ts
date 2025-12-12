import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import OpenAI from "npm:openai";

console.log("🚀 ~ deno.ts ~ generate-identity-prompt");

const BASE_URL = "https://openrouter.ai/api/v1";
const MODEL_NAME = "qwen/qwen3-235b-a22b-2507";
const API_SECRET = Deno.env.get("OPENROUTER_API_SECRET");

const identityPromptTemplate = `你是一个AI输入预测引擎的提示词生成器。请根据用户身份"{identity}"，生成一段用于预测其后续输入的上下文提示词。

该提示词需包含以下三个关键部分，以引导AI进行精准的、符合身份场景的预测：

1. **典型输入任务**：列出1-3个该身份用户最常向AI求助或查询的核心任务类型（例如：不是"查资料"，而是"解读会计准则"、"生成财务公式"）。

2. **典型输入示例**：提供2-3句该身份用户极具代表性的、口语化的提问开头或短语。这些示例应能体现其专业领域的语言习惯和意图。

3. **预测方向指引**：明确指出针对此身份，AI预测时应优先考虑的方向或内容类型（例如：应倾向于提供数据、法规引用、模板草案，而非创意文案）。

请将以上内容整合为一段自然、连贯的文本，作为AI预测模型的背景知识。总长度不超过200Token。`;

Deno.serve(async (req) => {
  try {
    // 1) 读取并校验 Authorization 头
    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) {
      console.warn("[generate-identity-prompt] missing or invalid Authorization header");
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
      console.warn("[generate-identity-prompt] JWT validation failed:", authError?.message);
      return new Response("Unauthorized", { status: 401 });
    }

    // 4) 验证用户账户状态
    const { data: userProfile, error: profileError } = await supabase
      .from("user_profiles")
      .select("status")
      .eq("user_id", user.id)
      .single();

    if (profileError) {
      console.warn("[generate-identity-prompt] failed to fetch user profile:", profileError.message);
      return new Response("Internal Server Error", { status: 500 });
    }

    if (!userProfile || userProfile.status !== "active") {
      console.warn(
        `[generate-identity-prompt] user ${user.id} status is ${userProfile?.status}, not active`,
      );
      return new Response("Forbidden", { status: 403 });
    }

    // 5) 读取并验证 request body
    const body = await req.json();
    const { identity }: { identity?: string } = body;

    if (!identity || typeof identity !== "string" || identity.trim().length === 0) {
      console.warn("[generate-identity-prompt] invalid identity provided");
      return new Response(
        JSON.stringify({ error: "Invalid identity" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    const trimmedIdentity = identity.trim().substring(0, 10);
    const startAt = Date.now();

    console.log(`[generate-identity-prompt] generating prompt for identity: ${trimmedIdentity}`);

    // 6) 调用 LLM 生成身份提示词
    let prompt = "";
    try {
      if (!API_SECRET) {
        throw new Error("API_SECRET is missing");
      }

      const client = new OpenAI({
        apiKey: API_SECRET,
        baseURL: BASE_URL,
      });

      const renderedTemplate = identityPromptTemplate.replace(
        "{identity}",
        trimmedIdentity,
      );

      const response = await client.chat.completions.create({
        model: MODEL_NAME,
        messages: [
          {
            role: "user",
            content: renderedTemplate,
          },
        ],
        temperature: 0,
      });

      if (response.choices && response.choices.length > 0) {
        const message = response.choices[0].message;
        if (message && message.content) {
          prompt = String(message.content).trim();
        }
      }
    } catch (err) {
      const errorMsg = (err as Error)?.message ?? "unknown_error";
      console.error(`[generate-identity-prompt] LLM request failed: ${errorMsg}`);
      return new Response(
        JSON.stringify({ error: "Failed to generate identity prompt" }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    if (!prompt) {
      console.warn("[generate-identity-prompt] empty prompt generated");
      return new Response(
        JSON.stringify({ error: "Generated prompt is empty" }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    // 7) 存储生成的提示词到数据库
    const { error: updateError } = await supabase
      .from("user_profiles")
      .update({
        user_identity_prompt: prompt,
      })
      .eq("user_id", user.id);

    if (updateError) {
      console.error(
        `[generate-identity-prompt] failed to store prompt: ${updateError.message}`,
      );
      return new Response(
        JSON.stringify({ error: "Failed to store prompt" }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    console.log(
      `[generate-identity-prompt] success - generated ${prompt.length} chars in ${Date.now() - startAt}ms`,
    );

    return new Response(
      JSON.stringify({
        success: true,
        prompt_length: prompt.length,
        generation_duration_ms: Date.now() - startAt,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      },
    );
  } catch (error) {
    const message = (error as Error)?.message ?? "unknown_error";
    console.error(`[generate-identity-prompt] request failed: ${message}`);
    return new Response(
      JSON.stringify({ error: (error as Error).message }),
      {
        status: 400,
        headers: { "Content-Type": "application/json" },
      },
    );
  }
});
