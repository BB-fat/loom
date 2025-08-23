import { ContentScriptContext } from "wxt/utils/content-script-context";
import ReactDOM from "react-dom/client";
import GhostText from "./GhostText";
import "./behavior-tracker";
import "./suggestion-client";

export default async function main(ctx: ContentScriptContext) {
  console.log("[loom] Content script loaded.");

  const ghostText = await createShadowRootUi(ctx, {
    name: "ghost-text",
    position: "inline",
    anchor: "body",
    onMount: (container) => {
      const div = document.createElement("div");
      container.appendChild(div);
      const root = ReactDOM.createRoot(div);
      root.render(<GhostText />);
      return root;
    },
    onRemove: (root) => {
      root?.unmount();
    },
  });

  ghostText.mount();
}
