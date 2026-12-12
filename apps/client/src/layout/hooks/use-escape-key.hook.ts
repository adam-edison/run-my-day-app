import { useEffect } from 'react';
import { Platform } from 'react-native';

export function useEscapeKey(isActive: boolean, onEscape: () => void): void {
  useEffect(() => {
    const target = isActive && Platform.OS === 'web' ? globalThis.document : null;
    const closeOnEscape = toEscapeListener(onEscape);
    target?.addEventListener('keydown', closeOnEscape, true);

    return () => target?.removeEventListener('keydown', closeOnEscape, true);
  }, [isActive, onEscape]);
}

function toEscapeListener(onEscape: () => void): (event: KeyboardEvent) => void {
  return event => {
    if (event.key === 'Escape') {
      onEscape();
    }
  };
}
