import { useRef, useEffect, useCallback } from "react";
import { insertSuggestionAtCaret } from "./utils";
import { CaretInfo } from "@/lib/caret";

interface GhostTextInlineProps {
  suggestion: string | null;
  caretInfo: CaretInfo | null;
  show: boolean;
  onSuggestionAccepted?: (text: string) => void;
}

export default function GhostTextInline({
  suggestion,
  caretInfo,
  show,
  onSuggestionAccepted,
}: GhostTextInlineProps) {
  const ref = useRef<HTMLDivElement>(null);
  const lastTargetEl = useRef<HTMLElement | null>(null);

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

  const handleAcceptSuggestion = useCallback(() => {
    if (suggestion && lastTargetEl.current) {
      insertSuggestionAtCaret(lastTargetEl.current, suggestion);
      onSuggestionAccepted?.(suggestion);
    }
  }, [suggestion, onSuggestionAccepted]);

  return (
    <div
      ref={ref}
      onClick={handleAcceptSuggestion}
      style={{
        display: show ? "block" : "none",
        position: "absolute",
        zIndex: Number.MAX_SAFE_INTEGER,
        color: "#9ca3af", // Light gray color for ghost text
        opacity: 0.7, // Additional opacity for more subtle appearance
        pointerEvents: "none",
        cursor: "pointer",
      }}
    >
      {suggestion}
    </div>
  );
}
