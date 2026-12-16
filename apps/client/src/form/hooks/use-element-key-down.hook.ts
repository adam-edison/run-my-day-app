import { useEffect } from 'react';
import { Platform } from 'react-native';

import type { ElementKeyDownInput } from '../form.domain';

export function useElementKeyDown({ elementRef, onKeyDown }: ElementKeyDownInput): void {
  useEffect(() => {
    const page = onKeyDown !== undefined && Platform.OS === 'web' ? globalThis.document : null;
    const listener = toElementListener({ elementRef, onKeyDown });
    page?.addEventListener('keydown', listener);

    return () => page?.removeEventListener('keydown', listener);
  }, [elementRef, onKeyDown]);
}

function toElementListener({ elementRef, onKeyDown }: ElementKeyDownInput) {
  return (event: KeyboardEvent) => {
    const element = elementRef.current as unknown as Node | null;

    if (element !== null && event.target === element) {
      onKeyDown?.(event);
    }
  };
}
