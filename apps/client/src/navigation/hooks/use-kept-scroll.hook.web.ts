import { type RefObject, useEffect, useLayoutEffect, useRef } from 'react';

export function useKeptScroll(openPages: unknown): void {
  const offsets = useRef(new Map<Element, number>());

  useEffect(() => {
    const keepOffset = keepScroll.bind(undefined, offsets);
    const page = globalThis.document;
    page.addEventListener('scroll', keepOffset, { capture: true, passive: true });

    return () => page.removeEventListener('scroll', keepOffset, { capture: true });
  }, []);

  useLayoutEffect(() => {
    for (const [element, offset] of offsets.current) {
      restoreScroll(element, offset);
    }
  }, [openPages]);
}

function keepScroll(offsets: RefObject<Map<Element, number>>, { target }: Event): void {
  if (!(target instanceof Element) || target.clientHeight === 0) {
    return;
  }

  for (const element of offsets.current.keys()) {
    if (!element.isConnected) {
      offsets.current.delete(element);
    }
  }

  offsets.current.set(target, target.scrollTop);
}

function restoreScroll(element: Element, offset: number): void {
  if (element.clientHeight > 0 && element.scrollTop === 0) {
    element.scrollTop = offset;
  }
}
