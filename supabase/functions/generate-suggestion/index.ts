import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import type { BrowserContext, Suggestion } from "@loom/shared";

console.log("Hello from Functions!");

Deno.serve(async (req) => {
  try {
    const body = await req.json();
    const { browserContext }: { browserContext: BrowserContext } = body;

    // 使用 shared 包中的类型 - 指定具体的 Suggestion 类型
    const suggestion: Suggestion<"text-suggestion"> = {
      id: crypto.randomUUID(),
      type: "text-suggestion",
      data: "Generated suggestion text", // 根据类型映射，这里应该是 string
    };

    // 处理浏览器上下文信息
    console.log("Browser Context ID:", browserContext.id);
    if (browserContext.cursorInfo) {
      console.log("Cursor Info:", browserContext.cursorInfo);
    }

    return new Response(
      JSON.stringify({
        suggestion,
        message: "Suggestion generated successfully",
      }),
      {
        headers: { "Content-Type": "application/json" },
      },
    );
  } catch (error) {
    return new Response(JSON.stringify({ error: (error as Error).message }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
});
