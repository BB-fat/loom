import React, { useRef, useState } from "react";
import { clsx } from "clsx";

interface SwitchProps {
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

const Switch: React.FC<SwitchProps> = ({
  checked = false,
  onChange,
  disabled = false,
  className,
  style,
}) => {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [glowPos, setGlowPos] = useState({ x: 0, y: 0 });
  const [isHovering, setIsHovering] = useState(false);

  const handleClick = () => {
    if (!disabled && onChange) {
      onChange(!checked);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled || !buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    setGlowPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  return (
    <button
      ref={buttonRef}
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={handleClick}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
      style={style}
      className={clsx(
        "group relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 border-transparent overflow-hidden",
        "bg-slate-200",
        "cursor-pointer transition-colors duration-200 ease-in-out",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
        {
          "cursor-not-allowed opacity-50": disabled,
        },
        className,
      )}
    >
      {/* Glow Effect Layer */}
      {!disabled && (
        <div
          className="absolute pointer-events-none transition-opacity duration-300"
          style={{
            left: 0,
            top: 0,
            width: "100%",
            height: "100%",
            opacity: isHovering ? 1 : 0,
            background: `radial-gradient(circle 20px at ${glowPos.x}px ${glowPos.y}px, rgba(255, 255, 255, 0.4), transparent)`,
          }}
        />
      )}

      <span className="sr-only">Use setting</span>
      <span
        aria-hidden="true"
        className={clsx(
          "pointer-events-none relative z-10 inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out",
          checked ? "translate-x-5" : "translate-x-0",
        )}
      />
    </button>
  );
};

export default Switch;
