import type { ComponentRef } from 'react';
import { useEffect, useRef } from 'react';
import type { View } from 'react-native';

const settleMilliseconds = 700;

export function useScrollIntoView(isActive: boolean, place: 'center' | 'start' = 'center') {
  const ref = useRef<ComponentRef<typeof View>>(null);

  useEffect(() => {
    const element = ref.current as unknown as HTMLElement | null;
    const scroller = isActive ? findScroller(element) : null;

    if (element === null || scroller === null) {
      return;
    }

    return scrollWhileSettling(element, scroller, place);
  }, [isActive, place]);

  return ref;
}

function scrollWhileSettling(
  element: HTMLElement,
  scroller: HTMLElement,
  place: 'center' | 'start'
): () => void {
  const observer = new ResizeObserver(() => scrollToPlace(element, scroller, place));
  const frame = requestAnimationFrame(() => {
    for (const content of scroller.children) {
      observer.observe(content);
    }
  });
  const timer = setTimeout(() => observer.disconnect(), settleMilliseconds);

  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    observer.disconnect();
  };
}

function scrollToPlace(
  element: HTMLElement,
  scroller: HTMLElement,
  place: 'center' | 'start'
): void {
  const row = element.getBoundingClientRect();
  const area = scroller.getBoundingClientRect();
  const roomAbove = place === 'center' ? (area.height - row.height) / 2 : 0;
  scroller.scrollTop += row.top - area.top - roomAbove;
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
