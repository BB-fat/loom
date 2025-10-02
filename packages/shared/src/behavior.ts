import type { Browser } from "./browser.ts";

export type BehaviorTypeMap = {
  "text-event": TextEvent;
  "input-event": InputEvent;
  "tab-event": TabEvent;
};

export type BehaviorType = keyof BehaviorTypeMap;

export interface Behavior<T extends BehaviorType = BehaviorType> {
  id: string;
  type: T;
  data?: BehaviorTypeMap[T];
}

export type BehaviorData = TextEvent | InputEvent | TabEvent;

export interface TextEvent {
  textContext?: TextContext;
  isComposing?: boolean;
}

export interface InputEvent {
  recentInput?: string;
  recentDeleted?: string;
}

export interface TextContext {
  beforeCursor?: string;
  afterCursor?: string;
  selectedText?: string;
  placeholder?: string;
}

export type TabOperation = "created" | "closed" | "switched";

export interface TabEvent {
  operation: TabOperation;
  tab?: Browser.tabs.Tab;
  fromTab?: Browser.tabs.Tab;
}
