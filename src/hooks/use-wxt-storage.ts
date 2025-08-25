import { useCallback, useEffect, useState } from "react";
import { type WxtStorageItem } from "#imports";

export default function useWXTStorage<
  TValue,
  TMetadata extends Record<string, unknown> = {},
>(storage: WxtStorageItem<TValue, TMetadata>, defaultValue?: TValue) {
  const [value, setValue] = useState<TValue | undefined>(defaultValue);

  useEffect(() => {
    let isMounted = true;

    storage.getValue().then((val) => {
      if (isMounted) {
        setValue(val ?? defaultValue);
      }
    });

    const unwatch = storage.watch((newValue) => {
      if (isMounted) {
        setValue(newValue ?? defaultValue);
      }
    });

    return () => {
      isMounted = false;
      unwatch();
    };
  }, [storage, defaultValue]);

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
