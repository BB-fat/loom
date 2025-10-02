export type BehaviorTypeMap = {
  "text-event": TextEvent;
  "input-event": InputEvent;
};

export type BehaviorType = keyof BehaviorTypeMap;

export default interface Behavior<T extends BehaviorType = BehaviorType> {
  id: string;
  type: T;
  data?: BehaviorTypeMap[T];
}

export type BehaviorData = TextEvent | InputEvent;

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
