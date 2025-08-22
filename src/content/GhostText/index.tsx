import { useKeyboardListener } from "@/hooks/keyboard";
import { createCaretObservable } from "@/lib/caret";
import { useRef, useState, useEffect, useCallback } from "react";

export default function GhostText() {
  const ref = useRef<HTMLDivElement>(null);
  const lastTargetEl = useRef<HTMLElement | null>(null);
  const [show, setShow] = useState(false);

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

  useEffect(() => {
    const subscription = createCaretObservable().subscribe((info) => {
      if (!ref.current) {
        return;
      }

      console.log("[loom] caret-event", info);

      if (info && info.pageRect && info.element) {
        const el = info.element as HTMLElement;
        if (el !== lastTargetEl.current) {
          lastTargetEl.current = el;
          syncGhostStyleFromTarget(el);
        }

        const hasSelection = Boolean(info.selection);

        if (!info.isComposing && !hasSelection) {
          setShow(true);
          const { left, top } = info.pageRect;
          ref.current.style.left = `${left}px`;
          ref.current.style.top = `${top}px`;
        } else {
          setShow(false);
        }
      } else {
        setShow(false);
      }
    });
    return () => {
      subscription.unsubscribe();
    };
  }, [syncGhostStyleFromTarget]);

  useKeyboardListener("keydown", (e) => {
    if (e.key === "Tab" && show && lastTargetEl.current) {
      e.preventDefault();
      insertSuggestionAtCaret(lastTargetEl.current, "Hello World");
      setShow(false);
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
      Hello World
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
  el.dispatchEvent(
    new InputEvent("input", {
      bubbles: true,
      inputType: "insertText",
      data: text,
    }),
  );
};
