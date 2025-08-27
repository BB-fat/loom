import { CaretInfo } from "./caret";

export default interface Behavior {
  id: string;
  type: BehaviorType;
  data?: BehaviorData;
}

export type BehaviorType = "caret-event" | "caret-lost";

export type BehaviorData = CaretEvent;

export interface CaretEvent extends CaretInfo {
  textContext?: TextContext;
}

export interface TextContext {
  beforeCursor?: string;
  afterCursor?: string;
  selectedText?: string;
  placeholder?: string;
}
