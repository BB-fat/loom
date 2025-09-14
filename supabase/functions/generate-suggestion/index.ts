import "jsr:@supabase/functions-js/edge-runtime.d.ts";

// 导入 shared 包中的类型和接口
import type { BrowserContext } from "@loom/shared/browser-context.ts";
import type { Suggestion } from "@loom/shared/suggestion.ts";

console.log("Hello from Functions!");

Deno.serve(async (req) => {
  try {
    const body = await req.json();
    const { browserContext }: { browserContext: BrowserContext } = body;

    // 使用 shared 包中的类型
    const suggestion: Suggestion = {
      id: crypto.randomUUID(),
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
