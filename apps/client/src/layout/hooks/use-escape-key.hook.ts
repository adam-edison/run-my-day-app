import { type RefObject, useEffect } from 'react';
import { Platform } from 'react-native';

import type { EscapeListenerInput, ViewElement } from '../layout.domain';

export function useEscapeKey(
  isActive: boolean,
  onEscape: () => void,
  insideRef?: RefObject<ViewElement | null>
): void {
  useEffect(() => {
    const target = isActive && Platform.OS === 'web' ? globalThis.document : null;
    const closeOnEscape = toEscapeListener({ onEscape, insideRef });
    target?.addEventListener('keydown', closeOnEscape, true);

    return () => target?.removeEventListener('keydown', closeOnEscape, true);
  }, [isActive, onEscape, insideRef]);
}

function toEscapeListener({ onEscape, insideRef }: EscapeListenerInput) {
  return (event: KeyboardEvent) => {
    if (event.key === 'Escape' && isInside(insideRef, event.target)) {
      onEscape();
    }
  };
}

function isInside(insideRef: EscapeListenerInput['insideRef'], target: EventTarget | null) {
  if (insideRef === undefined) {
    return true;
  }

  const inside = insideRef.current as unknown as Node | null;
  return target instanceof Node && inside !== null && inside.contains(target);
}
