export * from "./browser-context.ts";
export * from "./suggestion.ts";
export * from "./browser.ts";
export * from "./behavior.ts";
export * from "./schema.ts";
export * from "./case.ts";

import type {
  BrowserContext,
  CursorInfo,
  TabInfo,
  ClipboardInfo,
} from "./browser-context.ts";
import type { Browser } from "./browser.ts";

function truncateFromStart(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength);
}

function truncateFromEnd(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(-maxLength);
}

/**
 * 限制 CursorInfo 中所有 string 字段的最大长度
 * - beforeCursor: 保留最后 maxLength 个字符
 * - afterCursor/selectedText/placeholder: 保留最前面 maxLength 个字符
 */
export function limitCursorInfoStrings(
  cursorInfo: CursorInfo,
  maxLength: number = 200,
): CursorInfo {
  const limited: CursorInfo = {
    beforeCursor:
      typeof cursorInfo.beforeCursor === "string"
        ? truncateFromEnd(cursorInfo.beforeCursor, maxLength)
        : cursorInfo.beforeCursor,
    afterCursor:
      typeof cursorInfo.afterCursor === "string"
        ? truncateFromStart(cursorInfo.afterCursor, maxLength)
        : cursorInfo.afterCursor,
    selectedText:
      typeof cursorInfo.selectedText === "string"
        ? truncateFromStart(cursorInfo.selectedText, maxLength)
        : cursorInfo.selectedText,
    placeholder:
      typeof cursorInfo.placeholder === "string"
        ? truncateFromStart(cursorInfo.placeholder, maxLength)
        : cursorInfo.placeholder,
    isComposing: cursorInfo.isComposing,
  };

  return limited;
}

/**
 * 限制 Tab 对象中 string 字段的最大长度
 */
function limitTabStrings(
  tab: Browser.tabs.Tab,
  maxLength: number = 100,
): Browser.tabs.Tab {
  return {
    ...tab,
    title:
      typeof tab.title === "string"
        ? truncateFromStart(tab.title, maxLength)
        : tab.title,
    url:
      typeof tab.url === "string"
        ? truncateFromStart(tab.url, maxLength)
        : tab.url,
  };
}

/**
 * 限制 TabInfo 中的数据大小
 * - tabs: 限制标签页数量
 * - 每个 tab 的字符串字段也会被限制
 */
function limitTabInfo(
  tabInfo: TabInfo,
  options: { maxTabs?: number; maxTabStringLength?: number } = {},
): TabInfo {
  const { maxTabs = 20, maxTabStringLength = 100 } = options;

  const limitedTabs = tabInfo.tabs
    .slice(0, maxTabs)
    .map((tab) => limitTabStrings(tab, maxTabStringLength));

  return {
    currentTab: limitTabStrings(tabInfo.currentTab, maxTabStringLength),
    tabs: limitedTabs,
  };
}

/**
 * 限制 ClipboardInfo 中的数据大小
 * - text: 限制剪贴板文本长度
 */
function limitClipboardInfo(
  clipboardInfo: ClipboardInfo,
  maxLength: number = 300,
): ClipboardInfo {
  return {
    text:
      typeof clipboardInfo.text === "string"
        ? truncateFromStart(clipboardInfo.text, maxLength)
        : clipboardInfo.text,
  };
}

export interface LimitBrowserContextOptions {
  /**
   * CursorInfo 中字符串字段的最大长度
   * @default 200
   */
  maxCursorStringLength?: number;
  /**
   * TabInfo 中最多保留的标签页数量
   * @default 20
   */
  maxTabs?: number;
  /**
   * Tab 对象中字符串字段的最大长度（title, url 等）
   * @default 100
   */
  maxTabStringLength?: number;
  /**
   * ClipboardInfo 中剪贴板文本的最大长度
   * @default 300
   */
  maxClipboardTextLength?: number;
}

/**
 * 限制 BrowserContext 中各个字段的大小，防止数据过大
 *
 * 适用于 background script 和 edge function，确保传输的数据量在合理范围内
 *
 * @param context - 原始的 BrowserContext
 * @param options - 限制选项
 * @returns 限制后的 BrowserContext
 */
export function limitBrowserContext(
  context: BrowserContext,
  options: LimitBrowserContextOptions = {},
): BrowserContext {
  const {
    maxCursorStringLength = 200,
    maxTabs = 20,
    maxTabStringLength = 100,
    maxClipboardTextLength = 300,
  } = options;

  return {
    ...context,
    cursorInfo: context.cursorInfo
      ? limitCursorInfoStrings(context.cursorInfo, maxCursorStringLength)
      : undefined,
    tabInfo: context.tabInfo
      ? limitTabInfo(context.tabInfo, { maxTabs, maxTabStringLength })
      : undefined,
    // TODO 暂时没想到什么好的办法限制 behaviorHistory 的大小
    behaviorHistory: context.behaviorHistory,
    clipboard: context.clipboard
      ? limitClipboardInfo(context.clipboard, maxClipboardTextLength)
      : undefined,
  };
}
