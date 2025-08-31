export type BehaviorType = "text-event";

export type BehaviorTypeMap = {
  "text-event": TextEvent;
};

export default interface Behavior<T extends BehaviorType = BehaviorType> {
  id: string;
  type: T;
  data?: BehaviorTypeMap[T];
}

export type BehaviorData = TextEvent;

export interface TextEvent {
  textContext?: TextContext;
}

export interface TextContext {
  beforeCursor?: string;
  afterCursor?: string;
  selectedText?: string;
  placeholder?: string;
}
