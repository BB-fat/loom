import { useEffect } from "react";

export function useKeyboardListener(
  eventType: "keydown" | "keyup" | "keypress",
  handler: (event: KeyboardEvent) => void,
  options?: {
    capture?: boolean;
    target?: Document | null;
  },
) {
  useEffect(() => {
    const target = options?.target || document;
    const capture = options?.capture || false;

    target.addEventListener(eventType, handler, capture);

    return () => {
      target.removeEventListener(eventType, handler, capture);
    };
  }, [eventType, handler, options?.target, options?.capture]);
}

export function useDOMEventListener<K extends keyof DocumentEventMap>(
  eventType: K,
  handler: (event: DocumentEventMap[K]) => void,
  options?: {
    capture?: boolean;
    target?: Document | null;
  },
) {
  useEffect(() => {
    const target = options?.target || document;
    const capture = options?.capture || false;

    target.addEventListener(eventType, handler, capture);

    return () => {
      target.removeEventListener(eventType, handler, capture);
    };
  }, [eventType, handler, options?.target, options?.capture]);
}
