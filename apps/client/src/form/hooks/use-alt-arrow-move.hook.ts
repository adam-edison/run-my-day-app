import { useEffect } from 'react';
import { Platform } from 'react-native';

import type { AltArrowMoveInput } from '../form.domain';

const OFFSETS: Partial<Record<string, number>> = { ArrowUp: -1, ArrowDown: 1 };

export function useAltArrowMove({ handleRef, onMove }: AltArrowMoveInput): void {
  useEffect(() => {
    const target = onMove !== undefined && Platform.OS === 'web' ? globalThis.document : null;
    const moveOnAltArrow = toAltArrowListener({ handleRef, onMove });
    target?.addEventListener('keydown', moveOnAltArrow);

    return () => target?.removeEventListener('keydown', moveOnAltArrow);
  }, [handleRef, onMove]);
}

function toAltArrowListener({ handleRef, onMove }: AltArrowMoveInput) {
  return (event: KeyboardEvent) => {
    const offset = OFFSETS[event.key];
    const handle = handleRef.current as unknown as Node | null;
    const isOnHandle = handle !== null && event.target === handle;

    if (event.altKey && offset !== undefined && isOnHandle) {
      event.preventDefault();
      onMove?.(offset);
    }
  };
}
