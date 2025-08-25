import { useEffect } from "react";

export function useKeyboardListener(
  eventType: "keydown" | "keyup" | "keypress",
  handler: (event: KeyboardEvent) => void,
  options?: {
    capture?: boolean;
    target?: Document | null;
  },
) {
  useDOMEventListener(
    eventType as keyof DocumentEventMap,
    handler as unknown as (
      event: DocumentEventMap[keyof DocumentEventMap],
    ) => void,
    options,
  );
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
    const providedTarget = options?.target;
    const target = providedTarget === undefined ? document : providedTarget;
    const capture = options?.capture ?? false;

    if (target === null) return;

    target.addEventListener(eventType, handler, capture);

    return () => {
      if (target === null) return;
      target.removeEventListener(eventType, handler, capture);
    };
  }, [eventType, handler, options?.target, options?.capture]);
}
