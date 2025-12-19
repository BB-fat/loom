import { onMessage } from "@/lib/message";
import { devMode } from "./dev-mode";

/**
 * Initialize developer mode message handlers
 */
export function initDevModeHandlers() {
  // Toggle developer mode
  onMessage("toggleDevMode", async () => {
    return await devMode.toggle();
  });

  // Get developer mode status
  onMessage("getDevModeStatus", async () => {
    return await devMode.isEnabled();
  });

  // Open case viewer in new tab
  onMessage("openCaseViewer", async () => {
    const enabled = await devMode.isEnabled();
    if (!enabled) {
      console.warn(
        "[DevMode] Case viewer cannot be opened - dev mode disabled",
      );
      return;
    }

    try {
      await browser.tabs.create({
        url: browser.runtime.getURL("/case-viewer.html"),
        active: true,
      });
    } catch (error) {
      console.error("[DevMode] Failed to open case viewer:", error);
    }
  });
}
