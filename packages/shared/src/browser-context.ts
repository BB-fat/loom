export type { Browser } from "@wxt-dev/browser";

export interface BrowserContext {
  id: string;
  cursorInfo?: CursorInfo;
  tabInfo?: TabInfo;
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
