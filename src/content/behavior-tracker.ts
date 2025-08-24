import { CaretInfo, createCaretObservable, EditableElement } from "@/lib/caret";
import Behavior from "@/lib/behavior";
import uuid from "@/lib/uuid";
import { sendMessage } from "@/lib/message";
import { Observable, share } from "rxjs";

class BehaviorTracker {
  private static instance: BehaviorTracker;

  private constructor() {
    this.caretObservable = createCaretObservable().pipe(share());

    this.caretObservable.subscribe((info) => {
      console.log("[loom] caret-event", info);
      const id = uuid();
      if (info) {
        const inputValue = this.getInputValue(info.element);
        const behavior: Behavior = {
          id,
          type: "caret-event",
          data: {
            ...info,
            inputValue: inputValue ?? undefined,
          },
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

  public readonly caretObservable: Observable<CaretInfo | null>;

  private getInputValue(element: EditableElement): string | null {
    if (
      element instanceof HTMLInputElement ||
      element instanceof HTMLTextAreaElement
    ) {
      return element.value;
    } else if (element.isContentEditable) {
      return element.textContent || element.innerText;
    }
    return null;
  }

  private sendBehavior(behavior: Behavior) {
    sendMessage("dispatchBehavior", behavior);
  }
}

const behaviorTracker = BehaviorTracker.getInstance();

export default behaviorTracker;
