import { type RefObject, useCallback, useEffect, useState } from 'react';
import type { FlatList } from 'react-native';

export function useRevealedRow<Item>(
  list: RefObject<FlatList<Item> | null>,
  index: number
): () => void {
  const [isMeasured, setIsMeasured] = useState(false);

  useEffect(() => {
    if (isMeasured && index >= 0) {
      list.current?.scrollToIndex({ index, viewPosition: 0.5, animated: false });
    }
  }, [list, index, isMeasured]);

  return useCallback(() => setIsMeasured(true), []);
}
