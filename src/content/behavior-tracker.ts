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
      // console.log("[loom] caret-event", info);
      const id = uuid();
      if (info) {
        const textContext = this.buildTextContext(info);
        const behavior: Behavior = {
          id,
          type: "text-event",
          data: {
            textContext,
            isComposing: info.isComposing,
          },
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
      const hasSelection = start !== end;

      let beforeCursor: string | undefined;
      let afterCursor: string | undefined;

      if (hasSelection) {
        // 有选中文本时，避免重叠
        beforeCursor = clamp(value.slice(0, start));
        afterCursor = clamp(value.slice(end));
      } else {
        // 无选中文本时，使用光标位置
        const dir = el.selectionDirection ?? "none";
        const caret = dir === "backward" ? start : end;
        beforeCursor = clamp(value.slice(0, caret));
        afterCursor = clamp(value.slice(caret));
      }

      const selectedText = clamp(
        hasSelection ? value.slice(start, end) : undefined,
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

    let beforeCursor: string | undefined;
    let afterCursor: string | undefined;

    const getTextFromRange = (range: Range): string => {
      const container = document.createElement("div");
      // Temporarily add to the DOM to allow `innerText` to be computed correctly.
      container.style.position = "absolute";
      container.style.left = "-9999px";
      container.style.whiteSpace = "pre-wrap";

      container.appendChild(range.cloneContents());
      document.body.appendChild(container);

      // `innerText` correctly handles line breaks from block elements (e.g., `<div>`).
      const text = container.innerText;

      document.body.removeChild(container);
      return text;
    };

    try {
      // Get the correct window and document for the element (may be in an iframe)
      const ownerDoc = el.ownerDocument || document;
      const ownerWindow = ownerDoc.defaultView || window;
      const sel = ownerWindow.getSelection();
      if (sel && sel.rangeCount > 0) {
        const baseRange = sel.getRangeAt(0);
        const isCollapsed = sel.isCollapsed;

        if (el.contains(baseRange.commonAncestorContainer)) {
          if (isCollapsed) {
            // 无选中文本时，使用光标位置
            const container = sel.focusNode || baseRange.endContainer;
            const offset = sel.focusOffset;

            // 计算光标前文本
            const beforeRange = ownerDoc.createRange();
            beforeRange.selectNodeContents(el);
            try {
              beforeRange.setEnd(container, offset);
              beforeCursor = clamp(getTextFromRange(beforeRange));
            } catch {
              // ignore
            }

            // 计算光标后文本
            const afterRange = ownerDoc.createRange();
            afterRange.selectNodeContents(el);
            try {
              afterRange.setStart(container, offset);
              afterCursor = clamp(getTextFromRange(afterRange));
            } catch {
              // ignore
            }
          } else {
            // 有选中文本时，避免重叠
            // 计算选区开始前的文本
            const beforeRange = ownerDoc.createRange();
            beforeRange.selectNodeContents(el);
            try {
              beforeRange.setEnd(
                baseRange.startContainer,
                baseRange.startOffset,
              );
              beforeCursor = clamp(getTextFromRange(beforeRange));
            } catch {
              // ignore
            }

            // 计算选区结束后的文本
            const afterRange = ownerDoc.createRange();
            afterRange.selectNodeContents(el);
            try {
              afterRange.setStart(baseRange.endContainer, baseRange.endOffset);
              afterCursor = clamp(getTextFromRange(afterRange));
            } catch {
              // ignore
            }
          }
        }
      }
    } catch {
      // 读取 selection/range 失败时忽略，返回已有字段
    }

    return { beforeCursor, afterCursor, selectedText, placeholder };
  }

  private sendBehavior(behavior: Behavior) {
    sendMessage("dispatchBehavior", behavior);
  }
}

const behaviorTracker = BehaviorTracker.getInstance();

export default behaviorTracker;
