import { type ComponentRef, useRef } from 'react';
import type { ScrollView } from 'react-native';

import type { FirstScroll } from '../routine-run.domain';

const ROOM_ABOVE_ROW = 33;

export function useFirstScroll() {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const scroll = useRef<FirstScroll>({
    rowTop: null,
    viewHeight: 0,
    contentHeight: 0,
    isDone: false,
  });

  return {
    scrollRef,
    measure(measured: Partial<FirstScroll>): void {
      Object.assign(scroll.current, measured);
      const { rowTop, viewHeight, contentHeight, isDone } = scroll.current;

      if (isDone || rowTop === null || viewHeight === 0 || contentHeight === 0) {
        return;
      }

      scroll.current.isDone = true;
      scrollRef.current?.scrollTo({ y: Math.max(0, rowTop - ROOM_ABOVE_ROW), animated: false });
    },
  };
}
