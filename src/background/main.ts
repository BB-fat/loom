import "./loom-agent";
import { isFirstLaunch } from "@/lib/storage";
import { initDevModeHandlers } from "./dev-mode-handlers";
import { onMessage } from "@/lib/message";
import flexbarClient from "./flexbar-client";

export default async function main() {
  console.log("[loom-background] Background script loaded.");

  // Initialize dev mode message handlers
  initDevModeHandlers();

  // Handle Flexbar suggestion clearing
  onMessage("clearFlexbarSuggestions", () => {
    flexbarClient.sendSuggestions([], false, undefined);
  });

  // 检查是否首次启动
  const firstLaunch = await isFirstLaunch.getValue();

  if (firstLaunch) {
    console.log("[loom-background] First launch detected, opening login page.");

    // 打开登录页面
    try {
      await browser.tabs.create({
        url: browser.runtime.getURL("/welcome.html"),
        active: true,
      });

      // 标记已不是首次启动
      await isFirstLaunch.setValue(false);
    } catch (error) {
      console.error("[loom-background] Failed to open login page:", error);
    }
  }
}
