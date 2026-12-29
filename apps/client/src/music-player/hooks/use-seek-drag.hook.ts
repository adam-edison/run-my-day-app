import { useCallback, useState } from 'react';
import type { GestureResponderEvent, LayoutChangeEvent } from 'react-native';

import { toPlaceInTrack } from '../seek.helpers';

export function useSeekDrag(lengthInSeconds: number, onSeek: (seconds: number) => void) {
  const [width, setWidth] = useState(0);
  const [left, setLeft] = useState(0);
  const [draggedSeconds, setDraggedSeconds] = useState<number | null>(null);
  const toSeconds = useCallback(
    (offset: number) => {
      const seconds = width === 0 ? 0 : (offset / width) * lengthInSeconds;
      return toPlaceInTrack(seconds, lengthInSeconds);
    },
    [width, lengthInSeconds]
  );

  return {
    draggedSeconds,
    dragProps: {
      onLayout: ({ nativeEvent }: LayoutChangeEvent) => setWidth(nativeEvent.layout.width),
      onStartShouldSetResponder: () => true,
      onMoveShouldSetResponder: () => true,
      onResponderTerminationRequest: () => false,
      onResponderGrant({ nativeEvent }: GestureResponderEvent): void {
        const { pageX, locationX } = nativeEvent;
        const seconds = toSeconds(locationX);
        setLeft(pageX - locationX);
        setDraggedSeconds(seconds);
      },
      onResponderMove({ nativeEvent }: GestureResponderEvent): void {
        const seconds = toSeconds(nativeEvent.pageX - left);
        setDraggedSeconds(seconds);
      },
      onResponderRelease({ nativeEvent }: GestureResponderEvent): void {
        const seconds = toSeconds(nativeEvent.pageX - left);
        setDraggedSeconds(null);
        onSeek(seconds);
      },
      onResponderTerminate: () => setDraggedSeconds(null),
    },
  };
}
