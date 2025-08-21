import { installCaretObservers } from "../lib/caret";

export default defineContentScript({
  matches: ["<all_urls>"],
  main() {
    console.log("Hello content.");

    const uninstall = installCaretObservers((info) => {
      console.log("[loom] caret-change", info);
    });

    // Cleanup if the page unloads
    window.addEventListener(
      "pagehide",
      () => {
        try {
          uninstall();
        } catch {
          // Swallow errors to not break the page
        }
      },
      { once: true },
    );
  },
});
