import { useEffect } from 'react';

export function useFocusRing(color: string): void {
  useEffect(() => {
    globalThis.document.documentElement.style.setProperty('--focus-ring', color);
  }, [color]);
}
