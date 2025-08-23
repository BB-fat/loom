import { createCaretObservable } from "@/lib/caret";
import Behavior from "@/lib/behavior";
import uuid from "@/lib/uuid";
import { sendMessage } from "@/lib/message";

class BehaviorTracker {
  private static instance: BehaviorTracker;
  private constructor() {
    createCaretObservable().subscribe((info) => {
      console.log("[loom] caret-event", info);
      const id = uuid();
      if (info) {
        const behavior: Behavior = {
          id,
          type: "caret-event",
          data: info,
        };
        this.sendBehavior(behavior);
      } else {
        const behavior: Behavior = {
          id,
          type: "caret-lost",
        };
        this.sendBehavior(behavior);
      }
    });
  }

  public static getInstance(): BehaviorTracker {
    if (!BehaviorTracker.instance) {
      BehaviorTracker.instance = new BehaviorTracker();
    }
    return BehaviorTracker.instance;
  }

  private sendBehavior(behavior: Behavior) {
    sendMessage("dispatchBehaviors", [behavior]);
  }
}

const behaviorTracker = BehaviorTracker.getInstance();

export default behaviorTracker;
