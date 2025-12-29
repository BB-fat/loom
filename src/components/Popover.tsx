import React, { useState, useRef, useEffect, useLayoutEffect } from "react";
import { clsx } from "clsx";

export interface PopoverProps {
  content: React.ReactNode;
  children: React.ReactNode;
  trigger?: "hover" | "click";
  placement?: "top" | "bottom" | "left" | "right";
  overlayClassName?: string;
  className?: string;
}

interface Position {
  top?: number;
  left?: number;
}

const Popover: React.FC<PopoverProps> = ({
  content,
  children,
  trigger = "hover",
  placement = "top",
  overlayClassName,
  className,
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [position, setPosition] = useState<Position>({});
  const [arrowPosition, setArrowPosition] = useState<React.CSSProperties>({});
  const [finalPlacement, setFinalPlacement] = useState(placement);
  const [animationState, setAnimationState] = useState<
    "entering" | "entered" | "exiting" | "exited"
  >("exited");
  const containerRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const animationTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const VIEWPORT_MARGIN = 8;
  const ARROW_OFFSET = 12; // 增加偏移量，给箭头留出空间

  const show = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (animationTimeoutRef.current) clearTimeout(animationTimeoutRef.current);
    setIsVisible(true);
    setAnimationState("entering");
    animationTimeoutRef.current = setTimeout(() => {
      setAnimationState("entered");
    }, 200);
  };

  const hide = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      setAnimationState("exiting");
      animationTimeoutRef.current = setTimeout(() => {
        setIsVisible(false);
        setAnimationState("exited");
      }, 150);
    }, 100);
  };

  const toggle = () => {
    if (
      isVisible ||
      animationState === "entering" ||
      animationState === "entered"
    ) {
      hide();
    } else {
      show();
    }
  };

  useLayoutEffect(() => {
    if (!isVisible || !containerRef.current || !popoverRef.current) return;

    const triggerRect = containerRef.current.getBoundingClientRect();
    const popoverRect = popoverRef.current.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    let top = 0;
    let left = 0;
    let currentPlacement = placement;

    // 1. 确定最佳放置方向 (flip logic)
    switch (placement) {
      case "top":
        if (
          triggerRect.top - popoverRect.height - ARROW_OFFSET <
          VIEWPORT_MARGIN
        ) {
          currentPlacement = "bottom";
        }
        break;
      case "bottom":
        if (
          triggerRect.bottom + popoverRect.height + ARROW_OFFSET >
          viewportHeight - VIEWPORT_MARGIN
        ) {
          currentPlacement = "top";
        }
        break;
      case "left":
        if (
          triggerRect.left - popoverRect.width - ARROW_OFFSET <
          VIEWPORT_MARGIN
        ) {
          currentPlacement = "right";
        }
        break;
      case "right":
        if (
          triggerRect.right + popoverRect.width + ARROW_OFFSET >
          viewportWidth - VIEWPORT_MARGIN
        ) {
          currentPlacement = "left";
        }
        break;
    }
    setFinalPlacement(currentPlacement);

    // 2. 计算 Popover 初始位置 (相对于 trigger 居中)
    switch (currentPlacement) {
      case "top":
        top = triggerRect.top - popoverRect.height - ARROW_OFFSET;
        left = triggerRect.left + triggerRect.width / 2 - popoverRect.width / 2;
        break;
      case "bottom":
        top = triggerRect.bottom + ARROW_OFFSET;
        left = triggerRect.left + triggerRect.width / 2 - popoverRect.width / 2;
        break;
      case "left":
        top = triggerRect.top + triggerRect.height / 2 - popoverRect.height / 2;
        left = triggerRect.left - popoverRect.width - ARROW_OFFSET;
        break;
      case "right":
        top = triggerRect.top + triggerRect.height / 2 - popoverRect.height / 2;
        left = triggerRect.right + ARROW_OFFSET;
        break;
    }

    // 3. 边界限制 (shift logic)
    // 确保 Popover 不会超出屏幕边缘
    if (currentPlacement === "top" || currentPlacement === "bottom") {
      const minLeft = VIEWPORT_MARGIN;
      const maxLeft = viewportWidth - popoverRect.width - VIEWPORT_MARGIN;
      left = Math.max(minLeft, Math.min(left, maxLeft));
    } else {
      const minTop = VIEWPORT_MARGIN;
      const maxTop = viewportHeight - popoverRect.height - VIEWPORT_MARGIN;
      top = Math.max(minTop, Math.min(top, maxTop));
    }

    setPosition({ top, left });

    // 4. 计算箭头位置
    // 箭头始终指向 Trigger 的中心
    const arrowStyle: React.CSSProperties = {};

    if (currentPlacement === "top" || currentPlacement === "bottom") {
      const triggerCenter = triggerRect.left + triggerRect.width / 2;
      // 箭头在 Popover 坐标系中的 left 值
      let arrowLeft = triggerCenter - left - 5; // 5 是箭头宽度的一半 (w-2.5 = 10px)

      // 限制箭头不超出 Popover 圆角区域
      const minArrowLeft = 8; // 圆角半径
      const maxArrowLeft = popoverRect.width - 18;
      arrowLeft = Math.max(minArrowLeft, Math.min(arrowLeft, maxArrowLeft));

      arrowStyle.left = arrowLeft;
    } else {
      const triggerCenter = triggerRect.top + triggerRect.height / 2;
      // 箭头在 Popover 坐标系中的 top 值
      let arrowTop = triggerCenter - top - 5;

      const minArrowTop = 8;
      const maxArrowTop = popoverRect.height - 18;
      arrowTop = Math.max(minArrowTop, Math.min(arrowTop, maxArrowTop));

      arrowStyle.top = arrowTop;
    }

    setArrowPosition(arrowStyle);
  }, [isVisible, placement]); // Re-calculate when placement prop changes

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node) &&
        popoverRef.current &&
        !popoverRef.current.contains(event.target as Node)
      ) {
        hide();
      }
    };

    if (
      trigger === "click" &&
      (isVisible ||
        animationState === "entering" ||
        animationState === "entered")
    ) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [trigger, isVisible, animationState]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (animationTimeoutRef.current)
        clearTimeout(animationTimeoutRef.current);
    };
  }, []);

  const handleMouseEnter = () => {
    if (trigger === "hover") show();
  };

  const handleMouseLeave = () => {
    if (trigger === "hover") hide();
  };

  const handleClick = (e: React.MouseEvent) => {
    if (trigger === "click") {
      e.stopPropagation();
      toggle();
    }
  };

  const handlePopoverMouseEnter = () => {
    if (trigger === "hover" && timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  const handlePopoverMouseLeave = () => {
    if (trigger === "hover") {
      hide();
    }
  };

  const getAnimationClass = () => {
    switch (animationState) {
      case "entering":
        return "popover-enter";
      case "entered":
        return "popover-enter-active";
      case "exiting":
        return "popover-exit";
      default:
        return "";
    }
  };

  return (
    <div
      ref={containerRef}
      className={clsx("relative inline-block", className)}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
    >
      {children}
      {isVisible && (
        <div
          ref={popoverRef}
          className={clsx(
            "fixed z-[9999] min-w-max max-w-[280px] rounded-lg bg-white/95 backdrop-blur-sm px-3 py-2 shadow-lg border border-slate-900/10",
            getAnimationClass(),
            overlayClassName,
          )}
          style={position}
          onMouseEnter={handlePopoverMouseEnter}
          onMouseLeave={handlePopoverMouseLeave}
        >
          {content}

          {/* Arrow Element */}
          <div
            className={clsx(
              "absolute w-2.5 h-2.5 bg-white border-slate-900/10 rotate-45 transform origin-center",
              finalPlacement === "top" && "-bottom-[5px] border-b border-r",
              finalPlacement === "bottom" && "-top-[6px] border-t border-l",
              finalPlacement === "left" && "-right-[5px] border-t border-r",
              finalPlacement === "right" && "-left-[6px] border-b border-l",
            )}
            style={arrowPosition}
          />
        </div>
      )}
    </div>
  );
};

export default Popover;
