import { CaretInfo } from "@/lib/caret";
import { useRef, useEffect, useState, useMemo } from "react";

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
      setBubbleBelow(availableTop < 16 + verticalOffset);
    }
  }, [suggestion, caretInfo, show, verticalOffset]);

  return (
    <>
      <div
        ref={bubbleRef}
        data-bubble-below={bubbleBelow}
        className="suggestion-bubble"
        style={{
          display: show ? "block" : "none",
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
