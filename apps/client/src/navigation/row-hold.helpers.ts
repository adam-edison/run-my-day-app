import type { MouseEvent, PointerEvent } from 'react';
import type { PressableProps } from 'react-native';

const holdMilliseconds = 550;

export function toHoldProps(onHold: (() => void) | undefined): PressableProps {
  if (onHold === undefined) {
    return {};
  }

  return {
    delayLongPress: holdMilliseconds,
    onLongPress: onHold,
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
