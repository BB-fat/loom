import { useCallback, useEffect, useState } from "react";
import { type WxtStorageItem } from "#imports";

export default function useWXTStorage<
  TValue,
  TMetadata extends Record<string, unknown> = {},
>(storage: WxtStorageItem<TValue, TMetadata>, defaultValue: TValue) {
  const [value, setValue] = useState<TValue | null>(
    (defaultValue as TValue | null) ?? null,
  );

  useEffect(() => {
    storage.getValue().then(setValue);
    const unwatch = storage.watch((newValue) => {
      setValue(newValue);
    });
    return () => {
      unwatch();
    };
  }, [storage]);

  const setter = useCallback(
    (nextValue: TValue) => {
      storage.setValue(nextValue);
      setValue(nextValue);
    },
    [storage],
  );

  return [value, setter] as const;
}
