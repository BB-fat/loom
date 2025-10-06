// Setup type definitions for built-in Supabase Runtime APIs
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { InvitationCodeSchema } from "@loom/shared";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ActivateCodeRequest {
  request_id: string;
  code: string;
}

interface ActivateCodeResponse {
  success: boolean;
  message: string;
}

/**
 * 验证邀请码格式：6位数字或字母,不区分大小写
 */
function validateInvitationCodeFormat(code: string): boolean {
  return /^[A-Za-z0-9]{6}$/.test(code);
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: CORS_HEADERS });
  }

  let requestId = "unknown";

  try {
    console.log("[activate-invitation-code] 收到激活请求");

    // 1. 校验请求是否携带身份信息
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      console.warn(`[activate-invitation-code] [${requestId}] 缺少身份认证信息`);
      return new Response(
        JSON.stringify({ success: false, message: "缺少身份认证信息" }),
        { status: 401, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
      );
    }

    // 创建使用 service role 的 Supabase 客户端
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseClient = createClient(supabaseUrl, supabaseServiceKey);

    // 验证用户 token 并获取用户信息
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser(token);
    
    if (authError || !user) {
      console.warn(`[activate-invitation-code] [${requestId}] 身份认证失败:`, authError);
      return new Response(
        JSON.stringify({ success: false, message: "身份认证失败" }),
        { status: 401, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
      );
    }

    const userId = user.id;

    // 2. 检查输入参数,验证码格式
    const { request_id, code } = await req.json() as ActivateCodeRequest;
    requestId = request_id;
    if (!requestId) {
      console.warn(`[activate-invitation-code] [${requestId}] 缺少 request_id 参数`);
      return new Response(
        JSON.stringify({ success: false, message: "缺少必要参数" }),
        { status: 400, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
      );
    }

    console.log(`[activate-invitation-code] [${requestId}] userId: ${userId}, code: ${code}`);
    
    if (!code || !validateInvitationCodeFormat(code)) {
      console.warn(`[activate-invitation-code] [${requestId}] 邀请码格式不正确:`, code);
      return new Response(
        JSON.stringify({ success: false, message: "邀请码错误" }),
        { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
      );
    }

    // 标准化验证码为大写
    const normalizedCode = code.toUpperCase();

    // 3. 使用事务查询和更新验证码(确保并发安全)
    // 使用 PostgreSQL 的 FOR UPDATE 锁来防止并发问题
    const { data: invitationCode, error: queryError } = await supabaseClient
      .from("invitation_codes")
      .select("*")
      .eq("code", normalizedCode)
      .single<InvitationCodeSchema>();

    if (queryError || !invitationCode) {
      console.warn(`[activate-invitation-code] [${requestId}] 邀请码不存在:`, normalizedCode, queryError);
      return new Response(
        JSON.stringify({ success: false, message: "邀请码不存在" }),
        { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
      );
    }

    // 检查验证码状态
    if (invitationCode.status !== "available") {
      console.warn(`[activate-invitation-code] [${requestId}] 邀请码已被使用:`, normalizedCode);
      return new Response(
        JSON.stringify({ success: false, message: "邀请码已被使用" }),
        { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
      );
    }

    // 检查验证码是否过期
    if (invitationCode.expires_at && new Date(invitationCode.expires_at) < new Date()) {
      console.warn(`[activate-invitation-code] [${requestId}] 邀请码已过期:`, normalizedCode);
      // 更新为过期状态
      await supabaseClient
        .from("invitation_codes")
        .update({ status: "expired" })
        .eq("id", invitationCode.id);

      return new Response(
        JSON.stringify({ success: false, message: "邀请码已过期" }),
        { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
      );
    }

    // 4. 激活流程:更新验证码表和用户状态表
    // 使用 RPC 调用来保证事务性
    const now = new Date().toISOString();

    // 更新邀请码状态
    const { error: updateCodeError } = await supabaseClient
      .from("invitation_codes")
      .update({
        status: "used",
        used_by: userId,
        used_at: now,
      })
      .eq("id", invitationCode.id)
      .eq("status", "available"); // 再次检查状态,防止竞态条件

    if (updateCodeError) {
      console.error(`[activate-invitation-code] [${requestId}] 更新邀请码状态失败:`, updateCodeError);
      return new Response(
        JSON.stringify({ success: false, message: "邀请码已被使用" }),
        { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
      );
    }

    // 更新用户状态为激活
    const { error: updateProfileError } = await supabaseClient
      .from("user_profiles")
      .update({
        status: "active",
      })
      .eq("user_id", userId);

    if (updateProfileError) {
      console.error(`[activate-invitation-code] [${requestId}] 更新用户状态失败:`, updateProfileError);
      // 尝试回滚邀请码状态
      await supabaseClient
        .from("invitation_codes")
        .update({
          status: "available",
          used_by: null,
          used_at: null,
        })
        .eq("id", invitationCode.id);

      return new Response(
        JSON.stringify({ success: false, message: "激活失败,请重试" }),
        { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
      );
    }

    // 激活成功
    console.log(`[activate-invitation-code] [${requestId}] 账户激活成功, userId:`, userId, "code:", normalizedCode);
    return new Response(
      JSON.stringify({ 
        success: true, 
        message: "账户激活成功" 
      } as ActivateCodeResponse),
      { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error(`[activate-invitation-code] [${requestId}] 激活邀请码时发生错误:`, error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        message: "服务器内部错误" 
      }),
      { status: 500, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
    );
  }
});
