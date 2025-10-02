import { CaretInfo, createCaretObservable } from "@/lib/caret";
import Behavior, { TextContext } from "@/lib/behavior";
import uuid from "@/lib/uuid";
import { sendMessage } from "@/lib/message";
import { Observable, share, debounceTime, map, pairwise, filter } from "rxjs";

interface InputSnapshot {
  beforeCursor: string;
  afterCursor: string;
  selectedText: string;
}

class TabBehaviorTracker {
  private static instance: TabBehaviorTracker;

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

    // 监听输入事件，计算内容差异
    // 1. 过滤掉空值和输入法组合状态（isComposing=true）的事件
    // 2. 用户停止输入 800ms 后才触发计算，避免频繁计算
    // 3. 配对前后快照，计算差异
    // 4. 只发送有实际内容变化的事件
    this.caretObservable
      .pipe(
        // 过滤：忽略空值和输入法工作中的事件
        filter((info) => {
          if (info === null) return false;
          // 输入法正在工作时（如输入拼音阶段），不处理事件
          if (info.isComposing) return false;
          return true;
        }),
        // 防抖：用户停止输入 800ms 后才触发
        debounceTime(800),
        // 创建内容快照
        map((info) => this.createInputSnapshot(info!)),
        // 配对前后两个快照
        pairwise(),
        // 计算内容差异
        map(([prev, curr]) => this.computeInputDiff(prev, curr)),
        // 过滤：只保留有实际变化的事件
        filter((diff) => {
          const hasInput = !!diff.recentInput && diff.recentInput.length > 0;
          const hasDeleted =
            !!diff.recentDeleted && diff.recentDeleted.length > 0;
          return hasInput || hasDeleted;
        }),
      )
      .subscribe((diff) => {
        const behavior: Behavior = {
          id: uuid(),
          type: "input-event",
          data: diff,
        };
        this.sendBehavior(behavior);
      });
  }

  public static getInstance(): TabBehaviorTracker {
    if (!TabBehaviorTracker.instance) {
      TabBehaviorTracker.instance = new TabBehaviorTracker();
    }
    return TabBehaviorTracker.instance;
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

  private createInputSnapshot(info: CaretInfo): InputSnapshot {
    const textContext = this.buildTextContext(info);
    return {
      beforeCursor: textContext.beforeCursor || "",
      afterCursor: textContext.afterCursor || "",
      selectedText: textContext.selectedText || "",
    };
  }

  private computeInputDiff(
    prev: InputSnapshot,
    curr: InputSnapshot,
  ): { recentInput?: string; recentDeleted?: string } {
    const prevContent =
      prev.beforeCursor + prev.selectedText + prev.afterCursor;
    const currContent =
      curr.beforeCursor + curr.selectedText + curr.afterCursor;

    if (prevContent === currContent) {
      return {};
    }

    // 计算新增和删除的内容
    const result: { recentInput?: string; recentDeleted?: string } = {};

    if (currContent.length > prevContent.length) {
      // 有新增内容
      const added = this.findAddedText(prevContent, currContent);
      if (added) result.recentInput = added;
    } else if (currContent.length < prevContent.length) {
      // 有删除内容
      const deleted = this.findDeletedText(prevContent, currContent);
      if (deleted) result.recentDeleted = deleted;
    } else {
      // 长度相同但内容不同，可能是替换操作
      const { added, deleted } = this.findReplacedText(
        prevContent,
        currContent,
      );
      if (added) result.recentInput = added;
      if (deleted) result.recentDeleted = deleted;
    }

    return result;
  }

  private findAddedText(prev: string, curr: string): string | undefined {
    // 找到最长公共前缀和后缀
    let prefixLen = 0;
    while (
      prefixLen < prev.length &&
      prefixLen < curr.length &&
      prev[prefixLen] === curr[prefixLen]
    ) {
      prefixLen++;
    }

    let suffixLen = 0;
    while (
      suffixLen < prev.length - prefixLen &&
      suffixLen < curr.length - prefixLen &&
      prev[prev.length - 1 - suffixLen] === curr[curr.length - 1 - suffixLen]
    ) {
      suffixLen++;
    }

    const added = curr.slice(prefixLen, curr.length - suffixLen);
    return added || undefined;
  }

  private findDeletedText(prev: string, curr: string): string | undefined {
    // 找到最长公共前缀和后缀
    let prefixLen = 0;
    while (
      prefixLen < prev.length &&
      prefixLen < curr.length &&
      prev[prefixLen] === curr[prefixLen]
    ) {
      prefixLen++;
    }

    let suffixLen = 0;
    while (
      suffixLen < prev.length - prefixLen &&
      suffixLen < curr.length - prefixLen &&
      prev[prev.length - 1 - suffixLen] === curr[curr.length - 1 - suffixLen]
    ) {
      suffixLen++;
    }

    const deleted = prev.slice(prefixLen, prev.length - suffixLen);
    return deleted || undefined;
  }

  private findReplacedText(
    prev: string,
    curr: string,
  ): { added?: string; deleted?: string } {
    // 找到最长公共前缀和后缀
    let prefixLen = 0;
    while (
      prefixLen < prev.length &&
      prefixLen < curr.length &&
      prev[prefixLen] === curr[prefixLen]
    ) {
      prefixLen++;
    }

    let suffixLen = 0;
    while (
      suffixLen < prev.length - prefixLen &&
      suffixLen < curr.length - prefixLen &&
      prev[prev.length - 1 - suffixLen] === curr[curr.length - 1 - suffixLen]
    ) {
      suffixLen++;
    }

    const deleted = prev.slice(prefixLen, prev.length - suffixLen);
    const added = curr.slice(prefixLen, curr.length - suffixLen);

    return {
      added: added || undefined,
      deleted: deleted || undefined,
    };
  }

  private sendBehavior(behavior: Behavior) {
    sendMessage("dispatchBehavior", behavior);
  }
}

const tabBehaviorTracker = TabBehaviorTracker.getInstance();

export default tabBehaviorTracker;
