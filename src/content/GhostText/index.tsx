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

  const show = suggestion && caretInfo?.element && !caretInfo.isComposing;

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
    }
  }, [suggestion, caretInfo, syncGhostStyleFromTarget]);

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
    <div
      ref={ref}
      style={{
        display: show ? "block" : "none",
        position: "absolute",
        zIndex: 2147483647,
        color: "#9ca3af", // Light gray color for ghost text
        opacity: 0.7, // Additional opacity for more subtle appearance
      }}
    >
      {suggestion}
    </div>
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
