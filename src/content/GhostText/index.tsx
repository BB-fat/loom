import { useKeyboardListener } from "@/hooks/keyboard";
import { useRef, useState, useEffect, useCallback, useMemo } from "react";
import behaviorTracker from "@/content/behavior-tracker";
import suggestionClient from "@/content/suggestion-client";
import { useObservable } from "@/hooks/observable";
import { filter, map } from "rxjs";
import { disabledSites } from "@/lib/storage";
import useWXTStorage from "@/hooks/use-wxt-storage";

export default function GhostText() {
  const ref = useRef<HTMLDivElement>(null);
  const lastTargetEl = useRef<HTMLElement | null>(null);
  const [suggestion, setSuggestion] = useState<string | null>(null);

  const caretInfo = useObservable(behaviorTracker.caretObservable);

  const show = !!(suggestion && caretInfo?.element && !caretInfo.isComposing);

  // 站点禁用状态：根据当前页面 hostname 检查是否在黑名单中
  const [disabledList] = useWXTStorage(disabledSites, [] as string[]);

  const siteDisabled = useMemo(() => {
    const host = window.location.hostname;
    return disabledList?.includes(host) ?? false;
  }, [disabledList]);

  const syncGhostStyleFromTarget = useCallback((el: HTMLElement) => {
    const ghostStyle = ref.current?.style;
    if (!ghostStyle) {
      return;
    }
    try {
      const cs = window.getComputedStyle(el);
      ghostStyle.fontFamily = cs.fontFamily;
      ghostStyle.fontSize = cs.fontSize;
      ghostStyle.fontWeight = cs.fontWeight as string;
      ghostStyle.fontStyle = cs.fontStyle;
      ghostStyle.letterSpacing = cs.letterSpacing;
      ghostStyle.lineHeight = cs.lineHeight;
      // Override color to light gray for ghost text appearance
      ghostStyle.color = "#9ca3af";
      // Keep ghost text inline metrics consistent with target's wrapping
      ghostStyle.whiteSpace = cs.whiteSpace || ghostStyle.whiteSpace;
    } catch {
      // If computed style fails, keep defaults
    }
  }, []);

  // Reset suggestion when caret changes
  useEffect(() => {
    if (caretInfo) {
      setSuggestion(null);
    }
  }, [caretInfo]);

  // Update suggestion when suggestion client emits a new suggestion
  useEffect(() => {
    const subscription = suggestionClient.suggestionObservable
      .pipe(
        map((s) => s.data),
        filter((s) => s.type === "text-suggestion"),
        map((s) => s.data as string),
      )
      .subscribe((text) => {
        if (siteDisabled) {
          return;
        }
        console.log("[loom] suggestion", text);
        setSuggestion(text);
      });

    return () => {
      subscription.unsubscribe();
    };
  }, [siteDisabled]);

  // ---------- 新增：末尾判定与气泡 ----------
  const bubbleRef = useRef<HTMLDivElement>(null);
  const [bubbleBelow, setBubbleBelow] = useState(false);
  const verticalOffset = useMemo(() => {
    const lh = caretInfo?.lineHeight ?? 16;
    return Math.max(8, Math.floor(lh * 0.2));
  }, [caretInfo?.lineHeight]);

  const atEnd = useMemo(() => {
    if (!caretInfo?.element) return false;
    const el = caretInfo.element as HTMLElement;
    if (isInputLike(el)) {
      const input = el;
      const s = input.selectionStart ?? 0;
      const e = input.selectionEnd ?? s;
      if (s != null && e != null && s !== e) return false; // 有选区视为中间
      const caretPos = input.selectionDirection === "backward" ? s : e;
      const len = (input.value ?? "").length;
      return caretPos === len;
    }
    // contenteditable
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return false;
    if (!sel.isCollapsed) return false; // 有选区视为中间
    try {
      const range = sel.getRangeAt(0).cloneRange();
      const focusNode = sel.focusNode;
      const focusOffset = sel.focusOffset ?? 0;
      if (!focusNode) return false;
      range.setStart(focusNode, focusOffset);
      // 设到根元素尾部
      range.setEnd(el, el.childNodes.length);
      const rest = range.toString();
      return rest.length === 0;
    } catch {
      return false;
    }
  }, [caretInfo]);

  const showInline = show && atEnd;
  const showBubble = show && !atEnd;

  // Update ghost text position and style when caret changes
  useEffect(() => {
    if (!suggestion || !caretInfo?.element) {
      return;
    }

    const el = caretInfo.element as HTMLElement;
    if (el !== lastTargetEl.current) {
      lastTargetEl.current = el;
      syncGhostStyleFromTarget(el);
    }

    if (caretInfo.pageRect) {
      const { left, top } = caretInfo.pageRect;
      if (ref.current) {
        ref.current.style.left = `${left}px`;
        ref.current.style.top = `${top}px`;
      }
      if (bubbleRef.current) {
        // arrow's left is 12px, width is 12px, so center is 18px from bubble's left
        const arrowCenterOffset = 18;
        bubbleRef.current.style.left = `${left - arrowCenterOffset}px`;
        bubbleRef.current.style.top = `${top}px`;
        const availableTop = top - window.scrollY;
        // 若上方空间不足，切到底部
        setBubbleBelow(availableTop < 16 + verticalOffset);
      }
    }
  }, [suggestion, caretInfo, syncGhostStyleFromTarget, verticalOffset]);

  useKeyboardListener("keydown", (e) => {
    if (!show) {
      return;
    }
    if (e.key === "Tab" && lastTargetEl.current) {
      e.preventDefault();
      insertSuggestionAtCaret(lastTargetEl.current, suggestion);
      setSuggestion(null);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setSuggestion(null);
    }
  });

  return (
    <>
      <div
        ref={ref}
        style={{
          display: showInline ? "block" : "none",
          position: "absolute",
          zIndex: Number.MAX_SAFE_INTEGER,
          color: "#9ca3af", // Light gray color for ghost text
          opacity: 0.7, // Additional opacity for more subtle appearance
          pointerEvents: "none",
        }}
      >
        {suggestion}
      </div>
      <div
        ref={bubbleRef}
        data-bubble-below={bubbleBelow}
        className="suggestion-bubble"
        style={{
          display: showBubble ? "block" : "none",
          position: "absolute",
          zIndex: Number.MAX_SAFE_INTEGER,
          maxWidth: "360px",
          padding: "8px 10px",
          lineHeight: 1.4,
          transform: bubbleBelow
            ? `translateY(${verticalOffset}px)`
            : `translateY(calc(-100% - ${verticalOffset}px))`,
          opacity: 1,
          transition: "opacity 0.2s ease, transform 0.2s ease",
          pointerEvents: "none",
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
        }}
      >
        <div>{suggestion}</div>
      </div>
      <style>{`
        @keyframes gradient-scroll {
          0% {
            background-position: 0% 50%;
          }
          50% {
            background-position: 100% 50%;
          }
          100% {
            background-position: 0% 50%;
          }
        }
        .suggestion-bubble {
          color: #1f2937;
          background: linear-gradient(140deg, #f8fafc, #eff6ff, #f0f9ff, #eff6ff, #f8fafc);
          background-size: 400% 400%;
          border: 1px solid rgba(0, 0, 0, 0.05);
          border-radius: 12px;
          box-shadow: 0 10px 25px -3px rgba(0, 0, 0, 0.08), 0 4px 6px -2px rgba(0, 0, 0, 0.04);
          animation: gradient-scroll 6s ease-in-out infinite;
        }
        .suggestion-bubble::after {
          content: "";
          position: absolute;
          left: 11px;
          width: 14px;
          height: 7px;
          background: inherit;
        }
        .suggestion-bubble[data-bubble-below="true"]::after {
          top: -6px;
          clip-path: polygon(50% 0%, 0% 100%, 100% 100%);
        }
        .suggestion-bubble[data-bubble-below="false"]::after {
          bottom: -6px;
          clip-path: polygon(50% 100%, 0 0, 100% 0);
          filter: drop-shadow(0 4px 2px rgba(0, 0, 0, 0.03));
        }
      `}</style>
    </>
  );
}

const isInputLike = (
  el: HTMLElement | null,
): el is HTMLInputElement | HTMLTextAreaElement => {
  return (
    !!el &&
    (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)
  );
};

const insertSuggestionAtCaret = (el: HTMLElement, text: string) => {
  if (!text) return;
  if (isInputLike(el)) {
    const input = el;
    const s = input.selectionStart ?? 0;
    const e = input.selectionEnd ?? s;
    const before = input.value.slice(0, s);
    const after = input.value.slice(e);
    input.value = before + text + after;
    const newPos = s + text.length;
    input.setSelectionRange(newPos, newPos);
    input.dispatchEvent(
      new InputEvent("input", {
        bubbles: true,
        inputType: "insertText",
        data: text,
      }),
    );
    return;
  }

  // contenteditable
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return;
  const range = sel.getRangeAt(0);
  range.deleteContents();
  const tn = document.createTextNode(text);
  range.insertNode(tn);
  const newRange = document.createRange();
  newRange.setStartAfter(tn);
  newRange.collapse(true);
  sel.removeAllRanges();
  sel.addRange(newRange);
  (el as HTMLElement).dispatchEvent(
    new InputEvent("input", {
      bubbles: true,
      inputType: "insertText",
      data: text,
    }),
  );
};
