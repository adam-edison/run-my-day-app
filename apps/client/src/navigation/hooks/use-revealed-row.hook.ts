import { type RefObject, useEffect } from 'react';
import type { FlatList } from 'react-native';

export function useRevealedRow<Item>(list: RefObject<FlatList<Item> | null>, index: number): void {
  useEffect(() => {
    if (index >= 0) {
      list.current?.scrollToIndex({ index, viewPosition: 0.5, animated: false });
    }
  }, [list, index]);
}
