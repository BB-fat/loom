import { CaretInfo, createCaretObservable } from "@/lib/caret";
import Behavior, { TextContext } from "@/lib/behavior";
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
        const textContext = this.buildTextContext(info);
        const behavior: Behavior = {
          id,
          type: "caret-event",
          data: {
            ...info,
            textContext,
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

  private buildTextContext(info: CaretInfo): TextContext {
    const MAX = 2000;
    const el = info.element;

    const clamp = (v?: string | null) => {
      if (v == null) return undefined;
      if (typeof v === "string" && /^\s*$/.test(v)) return undefined;
      if (typeof v === "string" && v.length > MAX) return v.slice(0, MAX);
      return v;
    };

    if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
      const value = el.value ?? "";
      const start = el.selectionStart ?? 0;
      const end = el.selectionEnd ?? start;
      const dir = el.selectionDirection ?? "none";
      const caret = dir === "backward" ? start : end;

      const beforeCursor = clamp(value.slice(0, caret));
      const afterCursor = clamp(value.slice(caret));
      const selectedText = clamp(
        start != null && end != null && start !== end
          ? value.slice(start, end)
          : undefined,
      );
      const placeholder = clamp(el.placeholder);

      return { beforeCursor, afterCursor, selectedText, placeholder };
    }

    // contenteditable
    const selectedText = clamp(info.selection?.text ?? undefined);
    const placeholder = clamp(
      (el.getAttribute("aria-placeholder") ||
        el.getAttribute("data-placeholder")) ??
        undefined,
    );

    return { selectedText, placeholder };
  }

  private sendBehavior(behavior: Behavior) {
    sendMessage("dispatchBehavior", behavior);
  }
}

const behaviorTracker = BehaviorTracker.getInstance();

export default behaviorTracker;
