import { CaretInfo } from "@/lib/caret";
import { useRef, useEffect, useState, useMemo } from "react";
import clsx from "clsx";

interface GhostTextBubbleProps {
  suggestion: string | null;
  caretInfo: CaretInfo | null;
  show: boolean;
}

export default function GhostTextBubble({
  suggestion,
  caretInfo,
  show,
}: GhostTextBubbleProps) {
  const bubbleRef = useRef<HTMLDivElement>(null);
  const [bubbleBelow, setBubbleBelow] = useState(false);

  const verticalOffset = useMemo(() => {
    const lh = caretInfo?.lineHeight ?? 16;
    return Math.max(8, Math.floor(lh * 0.2));
  }, [caretInfo?.lineHeight]);

  // Update bubble position when caret changes
  useEffect(() => {
    if (!suggestion || !caretInfo?.element || !show) {
      return;
    }

    if (caretInfo.pageRect && bubbleRef.current) {
      const { left, top } = caretInfo.pageRect;
      // arrow's left is 12px, width is 12px, so center is 18px from bubble's left
      const arrowCenterOffset = 18;
      bubbleRef.current.style.left = `${left - arrowCenterOffset}px`;
      bubbleRef.current.style.top = `${top}px`;
      const availableTop = top - window.scrollY;
      // 若上方空间不足，切到底部
      const shouldBeBelow = availableTop < 16 + verticalOffset;
      const caretHeight = caretInfo.lineHeight ?? 16;
      // 动态设置位移变量，配合 Tailwind 的 translate-y-[var(--bubble-translate-y)]
      bubbleRef.current.style.setProperty(
        "--bubble-translate-y",
        shouldBeBelow
          ? `${caretHeight}px`
          : `calc(-100% - ${verticalOffset}px)`,
      );
      setBubbleBelow(shouldBeBelow);
    }
  }, [suggestion, caretInfo, show, verticalOffset]);

  return (
    <>
      <div
        ref={bubbleRef}
        data-bubble-below={bubbleBelow}
        className={clsx(
          // container
          "suggestion-bubble bg-ghost-gradient animate-gradient-scroll",
          show ? "block" : "hidden",
          // positioning & layout
          "absolute z-[2147483647] max-w-[360px] px-[10px] py-[6px]",
          // text & behavior
          "leading-[1.4] pointer-events-none whitespace-pre-wrap break-words",
          // dynamic translate offset
          "transform translate-y-[var(--bubble-translate-y)]",
        )}
      >
        <div>{suggestion}</div>
      </div>
    </>
  );
}
