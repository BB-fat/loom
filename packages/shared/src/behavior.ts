import type { Browser } from "./browser.ts";
import type { Suggestion } from "./suggestion.ts";

export type BehaviorTypeMap = {
  "text-event": TextEvent;
  "input-event": InputEvent;
  "tab-event": TabEvent;
  "suggestion-event": SuggestionEvent;
};

export type BehaviorType = keyof BehaviorTypeMap;

export interface Behavior<T extends BehaviorType = BehaviorType> {
  id: string;
  type: T;
  data?: BehaviorTypeMap[T];
}

export type BehaviorData = TextEvent | InputEvent | TabEvent | SuggestionEvent;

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

export type SuggestionOperation = "accepted" | "rejected";

export interface SuggestionEvent {
  operation: SuggestionOperation;
  suggestion?: Suggestion;
}
