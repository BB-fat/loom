import { useEffect, useState } from "react";
import { Observable } from "rxjs";

/**
 * Hook for subscribing to RxJS Observable with default value support
 * @param observable$ The Observable to subscribe to
 * @param defaultValue The default value to use before the Observable emits
 * @returns The current value from the Observable or default value
 */
export function useObservable<T>(
  observable$: Observable<T> | undefined,
  defaultValue: T,
): T;

/**
 * Hook for subscribing to RxJS Observable without default value
 * @param observable$ The Observable to subscribe to
 * @returns The current value from the Observable or undefined
 */
export function useObservable<T>(
  observable$: Observable<T> | undefined,
): T | undefined;

export function useObservable<T>(
  observable$: Observable<T> | undefined,
  defaultValue?: T,
): T | undefined {
  const [value, setValue] = useState<T | undefined>(defaultValue);

  useEffect(() => {
    if (!observable$) {
      return;
    }

    const subscription = observable$.subscribe({
      next: (nextValue) => {
        setValue(nextValue);
      },
      error: (error) => {
        console.error("Observable error:", error);
        // Keep the current value on error, don't reset to default
      },
    });

    return () => subscription.unsubscribe();
  }, [observable$]);

  return value;
}
