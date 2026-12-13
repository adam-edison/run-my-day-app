import { type RefObject, useEffect } from 'react';
import { Platform } from 'react-native';

import type { ViewElement } from '../layout.domain';

export function useOutsidePress(
  insideRefs: RefObject<ViewElement | null>[],
  onOutsidePress: () => void
): void {
  useEffect(() => {
    const target = Platform.OS === 'web' ? globalThis.document : null;
    const closeOutside = toOutsideListener(insideRefs, onOutsidePress);
    target?.addEventListener('pointerdown', closeOutside, true);
    target?.addEventListener('focusin', closeOutside, true);

    return () => {
      target?.removeEventListener('pointerdown', closeOutside, true);
      target?.removeEventListener('focusin', closeOutside, true);
    };
  }, [insideRefs, onOutsidePress]);
}

function toOutsideListener(
  insideRefs: RefObject<ViewElement | null>[],
  onOutsidePress: () => void
): (event: Event) => void {
  return event => {
    if (isOutside(insideRefs, event.target)) {
      onOutsidePress();
    }
  };
}

function isOutside(insideRefs: RefObject<ViewElement | null>[], target: EventTarget | null) {
  const appRoot = globalThis.document.getElementById('root');

  if (!(target instanceof Node) || appRoot?.contains(target) !== true) {
    return false;
  }

  return !insideRefs.some(ref => ref.current instanceof Node && ref.current.contains(target));
}
