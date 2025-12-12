import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { generateIdentityPrompt } from "../generate-identity-prompt/index.ts";

console.log("🚀 ~ update-user-identity");

interface UpdateUserIdentityRequest {
  identity?: string | null;
  enabled?: boolean;
}

Deno.serve(async (req) => {
  const requestId = crypto.randomUUID().slice(0, 8);
  const startTime = Date.now();
  
  try {
    console.log(`[update-user-identity][${requestId}] request received`);

    // 1) 读取并校验 Authorization 头
    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) {
      console.warn(`[update-user-identity][${requestId}] missing or invalid Authorization header`);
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
      console.warn(`[update-user-identity][${requestId}] JWT validation failed:`, authError?.message);
      return new Response("Unauthorized", { status: 401 });
    }

    console.log(`[update-user-identity][${requestId}] authenticated user: ${user.id}`);

    // 4) 验证用户账户状态
    console.log(`[update-user-identity][${requestId}] fetching user profile for user ${user.id}`);
    const { data: userProfile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("user_id", user.id)
      .single();

    if (profileError) {
      console.error(`[update-user-identity][${requestId}] failed to fetch user profile:`, profileError.message);
      return new Response("Internal Server Error", { status: 500 });
    }

    if (!userProfile || userProfile.status !== "active") {
      console.warn(
        `[update-user-identity][${requestId}] user ${user.id} status is ${userProfile?.status}, not active`,
      );
      return new Response("Forbidden", { status: 403 });
    }

    console.log(`[update-user-identity][${requestId}] current profile state:`, {
      identity: userProfile.user_identity,
      enabled: userProfile.user_identity_enabled,
      hasPrompt: !!userProfile.user_identity_prompt,
    });

    // 5) 读取并验证 request body
    const body: UpdateUserIdentityRequest = await req.json();
    const { identity, enabled } = body;

    console.log(`[update-user-identity][${requestId}] request params:`, {
      identity: identity === undefined ? "undefined" : identity === null ? "null" : identity,
      enabled: enabled === undefined ? "undefined" : enabled,
    });

    // 至少需要提供一个参数
    if (identity === undefined && enabled === undefined) {
      console.warn(`[update-user-identity][${requestId}] validation failed: no parameters provided`);
      return new Response(
        JSON.stringify({ error: "At least one parameter (identity or enabled) must be provided" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    // 验证 identity 长度（如果提供）
    if (identity !== undefined && identity !== null) {
      const trimmedIdentity = identity.trim();
      if (trimmedIdentity.length > 10) {
        console.warn(`[update-user-identity][${requestId}] validation failed: identity exceeds 10 characters (length: ${trimmedIdentity.length})`);
        return new Response(
          JSON.stringify({ error: "Identity must not exceed 10 characters" }),
          {
            status: 400,
            headers: { "Content-Type": "application/json" },
          },
        );
      }
    }

    // 使用 service role 进行数据库更新（绕过 RLS 策略）
    console.log(`[update-user-identity][${requestId}] initializing service role client for database updates`);
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseService = createClient(supabaseUrl, supabaseServiceKey);

    const updates: Record<string, string | boolean | null> = {};
    let shouldGeneratePrompt = false;
    let shouldClearPrompt = false;

    // 处理 identity 清空的情况
    if (identity === null) {
      console.log(`[update-user-identity][${requestId}] clearing identity for user ${user.id}`);
      updates.user_identity = null;
      updates.user_identity_enabled = false;
      updates.user_identity_prompt = null;
      console.log(`[update-user-identity][${requestId}] will clear all identity-related fields`);
    } else {
      // 处理 identity 更新
      if (identity !== undefined) {
        const trimmedIdentity = identity.trim() || null;
        const identityChanged = trimmedIdentity !== userProfile.user_identity;
        
        if (identityChanged) {
          console.log(`[update-user-identity][${requestId}] identity change detected: "${userProfile.user_identity}" -> "${trimmedIdentity}"`);
          updates.user_identity = trimmedIdentity;
          
          // 如果身份变化且功能已启用，需要重新生成 prompt
          if (trimmedIdentity && userProfile.user_identity_enabled) {
            shouldGeneratePrompt = true;
            console.log(`[update-user-identity][${requestId}] will regenerate prompt due to identity change (feature enabled)`);
          }
        } else {
          console.log(`[update-user-identity][${requestId}] identity unchanged: "${trimmedIdentity}"`);
        }
      }

      // 处理 enabled 更新
      if (enabled !== undefined) {
        const currentEnabled = userProfile.user_identity_enabled ?? false;
        
        if (enabled !== currentEnabled) {
          console.log(`[update-user-identity][${requestId}] enabled status change: ${currentEnabled} -> ${enabled}`);
          updates.user_identity_enabled = enabled;
          
          if (enabled) {
            // 启用功能
            const finalIdentity = updates.user_identity ?? userProfile.user_identity;
            if (finalIdentity) {
              // 如果没有缓存的 prompt 或身份刚刚变化，需要生成 prompt
              if (!userProfile.user_identity_prompt || updates.user_identity !== undefined) {
                shouldGeneratePrompt = true;
                const reason = !userProfile.user_identity_prompt ? "no cached prompt" : "identity changed";
                console.log(`[update-user-identity][${requestId}] will generate prompt (${reason})`);
              } else {
                console.log(`[update-user-identity][${requestId}] using existing cached prompt`);
              }
            } else {
              // 没有身份，不能启用
              console.warn(`[update-user-identity][${requestId}] validation failed: cannot enable without identity`);
              return new Response(
                JSON.stringify({ error: "Cannot enable identity feature without setting an identity" }),
                {
                  status: 400,
                  headers: { "Content-Type": "application/json" },
                },
              );
            }
          } else {
            // 禁用功能，清除缓存的 prompt
            shouldClearPrompt = true;
            updates.user_identity_prompt = null;
            console.log(`[update-user-identity][${requestId}] will clear cached prompt (feature disabled)`);
          }
        } else {
          console.log(`[update-user-identity][${requestId}] enabled status unchanged: ${enabled}`);
        }
      }
    }

    // 如果没有任何变化，直接返回
    if (Object.keys(updates).length === 0) {
      console.log(`[update-user-identity][${requestId}] no changes detected, returning current profile`);
      return new Response(
        JSON.stringify({ success: true, profile: userProfile }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    // 执行数据库更新（使用 service role）
    console.log(`[update-user-identity][${requestId}] executing database update with service role:`, {
      updateFields: Object.keys(updates),
      updates: updates,
    });
    
    const { data: updatedProfile, error: updateError } = await supabaseService
      .from("user_profiles")
      .update(updates)
      .eq("user_id", user.id)
      .select()
      .single();

    if (updateError) {
      console.error(`[update-user-identity][${requestId}] database update failed:`, {
        error: updateError.message,
        code: updateError.code,
        details: updateError.details,
      });
      return new Response(
        JSON.stringify({ error: "Failed to update user profile" }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    console.log(`[update-user-identity][${requestId}] database update successful`);

    // 如果需要生成 prompt，调用内部函数
    if (shouldGeneratePrompt && !shouldClearPrompt) {
      const finalIdentity = updates.user_identity ?? userProfile.user_identity;
      try {
        console.log(`[update-user-identity][${requestId}] calling generate-identity-prompt for identity: "${finalIdentity}"`);
        const promptStartTime = Date.now();
        
        await generateIdentityPrompt(user.id, finalIdentity);
        
        const promptDuration = Date.now() - promptStartTime;
        console.log(`[update-user-identity][${requestId}] prompt generation completed in ${promptDuration}ms`);
        
        // 重新读取更新后的 profile（包含生成的 prompt）
        console.log(`[update-user-identity][${requestId}] fetching refreshed profile with generated prompt`);
        const { data: refreshedProfile } = await supabaseService
          .from("user_profiles")
          .select("*")
          .eq("user_id", user.id)
          .single();
        
        if (refreshedProfile) {
          const totalDuration = Date.now() - startTime;
          console.log(`[update-user-identity][${requestId}] success with prompt generation, total duration: ${totalDuration}ms`);
          return new Response(
            JSON.stringify({ success: true, profile: refreshedProfile }),
            {
              status: 200,
              headers: { "Content-Type": "application/json" },
            },
          );
        }
      } catch (err) {
        const errorMsg = (err as Error)?.message ?? "unknown_error";
        console.error(`[update-user-identity][${requestId}] prompt generation failed:`, {
          error: errorMsg,
          identity: finalIdentity,
        });
        // 即使 prompt 生成失败，基本的身份更新已经成功，返回部分成功
        return new Response(
          JSON.stringify({ 
            success: true, 
            profile: updatedProfile,
            warning: "Identity updated but prompt generation failed" 
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" },
          },
        );
      }
    }

    const totalDuration = Date.now() - startTime;
    console.log(`[update-user-identity][${requestId}] success, duration: ${totalDuration}ms`);
    return new Response(
      JSON.stringify({ success: true, profile: updatedProfile }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      },
    );
  } catch (error) {
    const message = (error as Error)?.message ?? "unknown_error";
    const stack = (error as Error)?.stack;
    console.error(`[update-user-identity][${requestId}] unhandled error:`, {
      message,
      stack,
    });
    return new Response(
      JSON.stringify({ error: message }),
      {
        status: 400,
        headers: { "Content-Type": "application/json" },
      },
    );
  }
});


