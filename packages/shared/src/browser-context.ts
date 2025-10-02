import type { Browser } from "./browser.ts";
import type { Behavior } from "./behavior.ts";

export interface BrowserContext {
  id: string;
  cursorInfo?: CursorInfo;
  tabInfo?: TabInfo;
  /**
   * 历史行为列表
   */
  behaviorHistory?: Behavior[];
  /**
   * 剪贴板信息
   */
  clipboard?: ClipboardInfo;
}

export interface ClipboardInfo {
  /**
   * 剪贴板文本内容
   */
  text?: string;
}

export interface CursorInfo {
  beforeCursor?: string;
  afterCursor?: string;
  selectedText?: string;
  placeholder?: string;
  isComposing?: boolean;
}

export interface TabInfo {
  /**
   * 当前活动标签页
   */
  currentTab: Browser.tabs.Tab;
  /**
   * 所有标签页
   */
  tabs: Browser.tabs.Tab[];
}
