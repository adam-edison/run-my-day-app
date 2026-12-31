import { useRef } from 'react';

import type { PressEvent } from '../../form/button.domain';
import { toPressTime } from '../press-time.helpers';

export function usePressTime(onPressed: (pressedAt: number) => void) {
  const startedAt = useRef<number | null>(null);

  return {
    onPressStart(event: PressEvent): void {
      startedAt.current = toPressTime(event);
    },
    onPress(event: PressEvent): void {
      const pressedAt = startedAt.current ?? toPressTime(event);
      startedAt.current = null;
      onPressed(pressedAt);
    },
  };
}
