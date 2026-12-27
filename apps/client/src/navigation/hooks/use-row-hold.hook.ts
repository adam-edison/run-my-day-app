import { type MouseEvent, type PointerEvent, useRef } from 'react';
import type { GestureResponderEvent, PressableProps } from 'react-native';

const holdMilliseconds = 550;

export function useRowHold(onHold: (() => void) | undefined): PressableProps {
  const isHeld = useRef(false);

  if (onHold === undefined) {
    return {};
  }

  return {
    delayLongPress: holdMilliseconds,
    onPressIn: () => {
      isHeld.current = false;
    },
    onLongPress: () => {
      isHeld.current = true;
      onHold();
    },
    onTouchEnd: (event: GestureResponderEvent) => {
      if (isHeld.current) {
        event.preventDefault();
      }
    },
    onContextMenu: (event: MouseEvent | PointerEvent) => {
      event.preventDefault();

      if (!isTouch(event)) {
        onHold();
      }
    },
  } as PressableProps;
}

function isTouch({ nativeEvent }: MouseEvent | PointerEvent): boolean {
  return 'pointerType' in nativeEvent && nativeEvent.pointerType === 'touch';
}
