import { concatMap, debounceTime, filter, from, map } from "rxjs";
import { BehaviorObservable } from ".";
import Behavior from "@/lib/behavior";

export default class TextSuggestion {
  constructor(behaviorObservable: BehaviorObservable) {
    behaviorObservable
      .pipe(
        map((message) => message.data),
        concatMap((behaviors) => from(behaviors)),
        filter(
          (behavior) =>
            behavior.type === "caret-event" || behavior.type === "caret-lost",
        ),
        debounceTime(500),
      )
      .subscribe((behavior: Behavior) => {
        this.processBehavior(behavior);
      });
  }

  private async processBehavior(behavior: Behavior): Promise<void> {
    // 在这里处理单个 Behavior
    console.log("Processing behavior:", behavior);
  }
}
