/**
 * 检测当前页面是否为 Loom 插件的内部页面
 *
 * 使用多层检测策略确保准确性和性能：
 * 1. 快速协议检查 - 排除 99.9% 的普通网页
 * 2. URL 验证 - 确保是本插件的页面，而非其他插件
 */

/**
 * 检测当前页面是否为 Loom 插件的内部页面
 *
 * @returns {boolean} true 表示是插件内部页面（popup、welcome、case-viewer 等）
 */
export function isExtensionInternalPage(): boolean {
  try {
    // 第一层：快速协议检查
    // 普通网页使用 http/https 协议，可以快速排除
    const protocol = window.location.protocol;
    if (!["chrome-extension:", "moz-extension:"].includes(protocol)) {
      return false; // 普通网页，快速退出
    }

    // 第二层：验证是否为本插件的页面
    // 使用浏览器 API 获取插件的 base URL，确保不会误判其他插件的页面
    const extensionUrl = browser.runtime.getURL("");
    const isOurExtension = window.location.href.startsWith(extensionUrl);

    return isOurExtension;
  } catch (error) {
    // 出错时保守处理，假定不是内部页面
    console.error("[loom] Extension page detection failed:", error);
    return false;
  }
}

/**
 * 判断 content script 是否应该在当前页面启用
 *
 * @returns {boolean} true 表示应该启用 content script
 */
export function shouldEnableContentScript(): boolean {
  // 内部页面不启用 content script
  if (isExtensionInternalPage()) {
    return false;
  }

  // 可以在这里添加其他检查条件
  // 例如：检查是否在站点黑名单中、是否是特殊协议页面等

  return true;
}
