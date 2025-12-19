import { ContentScriptContext } from "wxt/utils/content-script-context";
import ReactDOM from "react-dom/client";
import Hint from "./Hint";
import "./tab-behavior";
import { onMessage } from "@/lib/message";
import { shouldEnableContentScript } from "@/lib/extension-page-detection";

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
