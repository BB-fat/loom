import { installCaretObservers } from "../lib/caret";

export default defineContentScript({
  matches: ["<all_urls>"],
  main() {
    console.log("Hello content.");

    // Create a floating element rendered at the caret position
    const caretWidget = document.createElement("div");
    caretWidget.setAttribute("data-loom-caret-widget", "");
    caretWidget.textContent = "Tab";
    const style = caretWidget.style;
    style.position = "absolute";
    style.left = "0px";
    style.top = "0px";
    style.transform = "translateY(-100%)";
    style.zIndex = "2147483647";
    style.padding = "2px 6px";
    style.borderRadius = "6px";
    style.background = "#111827"; // gray-900
    style.color = "#ffffff";
    style.fontSize = "12px";
    style.lineHeight = "1";
    style.fontFamily =
      "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, 'Apple Color Emoji', 'Segoe UI Emoji'";
    style.boxShadow = "0 4px 10px rgba(0,0,0,0.2)";
    style.pointerEvents = "none";
    style.userSelect = "none";
    style.display = "none";
    document.body.appendChild(caretWidget);

    const uninstall = installCaretObservers((info) => {
      console.log("[loom] caret-change", info);
      try {
        if (info && info.pageRect) {
          const { left, top } = info.pageRect;
          caretWidget.style.left = `${left}px`;
          caretWidget.style.top = `${top}px`;
          caretWidget.style.display = "block";
        } else {
          caretWidget.style.display = "none";
        }
      } catch {
        // Swallow errors to not break the page
      }
    });

    // Cleanup if the page unloads
    window.addEventListener(
      "pagehide",
      () => {
        try {
          uninstall();
          if (caretWidget.parentNode) {
            caretWidget.parentNode.removeChild(caretWidget);
          }
        } catch {
          // Swallow errors to not break the page
        }
      },
      { once: true },
    );
  },
});
