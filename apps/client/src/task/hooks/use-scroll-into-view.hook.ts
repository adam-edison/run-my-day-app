import type { ComponentRef } from 'react';
import { useEffect, useRef } from 'react';
import type { View } from 'react-native';

export function useScrollIntoView(isActive: boolean, place: 'center' | 'start' = 'center') {
  const ref = useRef<ComponentRef<typeof View>>(null);

  useEffect(() => {
    if (!isActive) {
      return;
    }

    const element = ref.current as unknown as HTMLElement | null;
    const frame = requestAnimationFrame(() => scrollToPlace(element, place));
    return () => cancelAnimationFrame(frame);
  }, [isActive, place]);

  return ref;
}

function scrollToPlace(element: HTMLElement | null, place: 'center' | 'start'): void {
  const scroller = findScroller(element);

  if (element === null || scroller === null) {
    return;
  }

  const row = element.getBoundingClientRect();
  const area = scroller.getBoundingClientRect();
  const roomAbove = place === 'center' ? (area.height - row.height) / 2 : 0;
  const offset = row.top - area.top - roomAbove;
  scroller.scrollTo({ top: scroller.scrollTop + offset });
}

function findScroller(element: HTMLElement | null): HTMLElement | null {
  let parent = element?.parentElement ?? null;

  while (parent !== null) {
    const { overflowY } = globalThis.getComputedStyle(parent);

    if (overflowY === 'auto' || overflowY === 'scroll') {
      return parent;
    }

    parent = parent.parentElement;
  }

  return null;
}
