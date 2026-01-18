import { ContentScriptContext } from "wxt/utils/content-script-context";
import ReactDOM from "react-dom/client";
import Hint from "./Hint";
import "./tab-behavior";
import { onMessage } from "@/lib/message";
import { shouldEnableContentScript } from "@/lib/extension-page-detection";
import { insertSuggestionAtCaret } from "./Hint/utils";
import supabase from "@/lib/supabase";

export default async function main(ctx: ContentScriptContext) {
  if (!shouldEnableContentScript()) {
    console.log("[loom] Content script disabled on extension internal page");
    return;
  }

  console.log("[loom] Content script loaded.");

  // 监听来自 background 的剪贴板读取请求
  onMessage("getClipboardText", async () => {
    try {
      const text = await navigator.clipboard.readText();
      return text;
    } catch (error) {
      console.error("[loom] Failed to read clipboard:", error);
      return undefined;
    }
  });

  // 监听来自 Flexbar 的建议接受请求
  onMessage("acceptSuggestion", async (message) => {
    const suggestion = message.data;
    console.log("[loom] Received acceptSuggestion from Flexbar:", suggestion);

    try {
      // 获取当前焦点元素
      const activeElement = document.activeElement as HTMLElement | null;

      if (!activeElement) {
        console.warn("[loom] No active element for acceptSuggestion");
        return;
      }

      // 检查是否是可编辑元素
      const isEditable =
        activeElement instanceof HTMLInputElement ||
        activeElement instanceof HTMLTextAreaElement ||
        activeElement.isContentEditable;

      if (!isEditable) {
        console.warn(
          "[loom] Active element is not editable for acceptSuggestion",
        );
        return;
      }

      // 插入建议文本
      insertSuggestionAtCaret(activeElement, suggestion.data);
      console.log("[loom] Suggestion inserted via Flexbar");

      // 更新数据库记录
      const { error } = await supabase
        .from("suggestions")
        .update({
          status: "accepted",
          accepted_at: new Date(),
        })
        .eq("id", suggestion.id)
        .select();

      if (error) {
        console.error("[loom] Failed to update suggestion status:", error);
      }
    } catch (error) {
      console.error("[loom] Failed to accept suggestion from Flexbar:", error);
    }
  });

  const ghostText = await createShadowRootUi(ctx, {
    name: "ghost-text",
    position: "inline",
    anchor: "body",
    onMount: (container) => {
      const div = document.createElement("div");
      container.appendChild(div);
      const root = ReactDOM.createRoot(div);
      root.render(<Hint />);
      return root;
    },
    onRemove: (root) => {
      root?.unmount();
    },
  });

  ghostText.mount();
}
