import { useCallback, useEffect, useState } from 'react';

export function useTimedValue<Value>(milliseconds: number) {
  const [shown, setShown] = useState<{ value: Value } | null>(null);

  useEffect(() => {
    if (shown === null) {
      return;
    }

    const timer = setTimeout(() => setShown(null), milliseconds);
    return () => clearTimeout(timer);
  }, [shown, milliseconds]);

  const show = useCallback((value: Value) => setShown({ value }), []);
  const clear = useCallback(() => setShown(null), []);
  return { value: shown?.value ?? null, show, clear };
}
