import { useRef } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

import type { PageListViewport } from '../navigation.domain';
import { isNearEnd } from '../page-list.helpers';

export function useEndReached(onEndReached: (() => void) | undefined) {
  const viewport = useRef<PageListViewport | null>(null);

  return {
    onScroll({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>): void {
      const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;
      viewport.current = { top: contentOffset.y, height: layoutMeasurement.height };

      if (isNearEnd(viewport.current, contentSize.height)) {
        onEndReached?.();
      }
    },
    onContentSizeChange(_width: number, contentHeight: number): void {
      if (viewport.current !== null && isNearEnd(viewport.current, contentHeight)) {
        onEndReached?.();
      }
    },
  };
}
