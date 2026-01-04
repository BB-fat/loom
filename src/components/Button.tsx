import React, { forwardRef, useRef, useState } from "react";
import { clsx } from "clsx";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger";
  size?: "default" | "small";
  loading?: boolean;
  block?: boolean;
  icon?: React.ReactNode;
  iconPosition?: "left" | "right";
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "default",
      loading = false,
      block = false,
      icon,
      iconPosition = "left",
      children,
      disabled,
      type = "button",
      ...props
    },
    ref,
  ) => {
    const buttonRef = useRef<HTMLButtonElement>(null);
    const [glowPos, setGlowPos] = useState({ x: 0, y: 0 });
    const [isHovering, setIsHovering] = useState(false);

    const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
      if (disabled || loading || !buttonRef.current) return;
      const rect = buttonRef.current.getBoundingClientRect();
      setGlowPos({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      });
      // 调用外部传入的 onMouseMove
      props.onMouseMove?.(e);
    };

    const handleMouseEnter = (e: React.MouseEvent<HTMLButtonElement>) => {
      setIsHovering(true);
      // 调用外部传入的 onMouseEnter
      props.onMouseEnter?.(e);
    };

    const handleMouseLeave = (e: React.MouseEvent<HTMLButtonElement>) => {
      setIsHovering(false);
      // 调用外部传入的 onMouseLeave
      props.onMouseLeave?.(e);
    };

    const baseStyles =
      "relative inline-flex items-center justify-center rounded-full font-bold cursor-pointer transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed overflow-hidden";

    const variants = {
      primary:
        "bg-[linear-gradient(135deg,_#7c3aed_0%,_#6d28d9_50%,_#4f46e5_100%)] text-white border-0 shadow-md hover:opacity-95 focus:ring-indigo-500",
      secondary:
        "bg-white/50 text-slate-700 border border-slate-200 hover:bg-slate-50 hover:border-slate-300 focus:ring-slate-200",
      danger:
        "bg-transparent text-red-500 border border-red-500 hover:bg-red-50 focus:ring-red-500",
    };

    const sizes = {
      default: "h-9 px-4 text-xs",
      small: "h-6 px-3 text-xs",
    };

    const isDisabled = disabled || loading;

    return (
      <button
        ref={(node) => {
          // Handle both the forwarded ref and the local buttonRef
          if (typeof ref === "function") {
            ref(node);
          } else if (ref) {
            ref.current = node;
          }
          buttonRef.current = node;
        }}
        type={type}
        {...props}
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className={clsx(
          baseStyles,
          variants[variant],
          sizes[size],
          block && "w-full",
          className,
        )}
        disabled={isDisabled}
      >
        {/* Glow Effect Layer */}
        {!isDisabled && (
          <div
            className="absolute pointer-events-none transition-opacity duration-300"
            style={{
              left: 0,
              top: 0,
              width: "100%",
              height: "100%",
              opacity: isHovering ? 1 : 0,
              background: `radial-gradient(circle 30px at ${glowPos.x}px ${glowPos.y}px, rgba(255, 255, 255, 0.25), transparent)`,
            }}
          />
        )}
        <span className="relative z-10 flex items-center justify-center">
          {loading && (
            <svg
              className="animate-spin -ml-1 mr-2 h-3 w-3 text-current"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              ></circle>
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              ></path>
            </svg>
          )}
          {!loading && icon && iconPosition === "left" && (
            <span className="mr-2 inline-flex items-center">{icon}</span>
          )}
          {children}
          {!loading && icon && iconPosition === "right" && (
            <span className="ml-2 inline-flex items-center">{icon}</span>
          )}
        </span>
      </button>
    );
  },
);

Button.displayName = "Button";

export default Button;
