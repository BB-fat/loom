import { CaretInfo } from "./caret";

export default interface Behavior {
  id: string;
  type: BehaviorType;
  data?: BehaviorData;
}

export type BehaviorType = "caret-event" | "caret-lost";

export type BehaviorData = CaretInfo;
