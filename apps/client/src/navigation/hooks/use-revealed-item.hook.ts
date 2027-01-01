import { router } from 'expo-router';
import { useState } from 'react';

import { useTimedValue } from '../../layout/hooks/use-timed-value.hook';
import { highlightMilliseconds } from '../../layout/layout.domain';
import { listPaths } from '../capture-kinds.helpers';
import type { AddedItem, AwaitedItem } from '../capture.domain';

export function useRevealedItem(pathname: string) {
  const { value: revealedItem, show } = useTimedValue<AddedItem>(highlightMilliseconds);
  const [awaited, setAwaited] = useState<AwaitedItem | null>(null);
  const isListOpen = awaited !== null && pathname === listPaths[awaited.item.kind];

  if (awaited !== null && (isListOpen || pathname !== awaited.from)) {
    setAwaited(null);

    if (isListOpen) {
      show(awaited.item);
    }
  }

  return {
    revealedItem,
    reveal: (item: AddedItem) => {
      const path = listPaths[item.kind];
      setAwaited({ item, from: pathname });

      if (pathname !== path) {
        router.dismissTo(path);
      }
    },
  };
}
