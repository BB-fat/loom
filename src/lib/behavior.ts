export type BehaviorTypeMap = {
  "text-event": TextEvent;
};

export type BehaviorType = keyof BehaviorTypeMap;

export default interface Behavior<T extends BehaviorType = BehaviorType> {
  id: string;
  type: T;
  data?: BehaviorTypeMap[T];
}

export type BehaviorData = TextEvent;

export interface TextEvent {
  textContext?: TextContext;
  isComposing?: boolean;
}

export interface TextContext {
  beforeCursor?: string;
  afterCursor?: string;
  selectedText?: string;
  placeholder?: string;
}
