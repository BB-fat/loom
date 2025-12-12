import { useCallback, useEffect, useState } from "react";
import { type WxtStorageItem } from "#imports";

export default function useWXTStorage<
  TValue,
  TMetadata extends Record<string, unknown> = {},
>(storage: WxtStorageItem<TValue, TMetadata>, defaultValue?: TValue) {
  const stableDefault = useRef(defaultValue).current;
  const [value, setValue] = useState<TValue | undefined>(stableDefault);

  useEffect(() => {
    let isMounted = true;

    storage.getValue().then((val) => {
      if (isMounted) {
        setValue(val ?? stableDefault);
      }
    });

    const unwatch = storage.watch((newValue) => {
      if (isMounted) {
        setValue(newValue ?? stableDefault);
      }
    });

    return () => {
      isMounted = false;
      unwatch();
    };
  }, [storage, stableDefault]);

  const setter = useCallback(
    (nextValue: TValue) => {
      storage.setValue(nextValue);
      // Optimistic update
      setValue(nextValue);
    },
    [storage],
  );

  return [value, setter] as const;
}
