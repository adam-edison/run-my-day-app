import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import type { ViewElement } from '../layout.domain';

export function useMenuFocus(isOpen: boolean) {
  const chosenItemRef = useRef<ViewElement>(null);
  const [menu, setMenu] = useState<ViewElement | null>(null);

  useEffect(() => {
    const element = isOpen && Platform.OS === 'web' ? toHtmlElement(menu) : null;

    if (element === null) {
      return;
    }

    (toHtmlElement(chosenItemRef.current) ?? toItems(element)[0])?.focus();
    const listener = toMenuListener(element);
    globalThis.document.addEventListener('keydown', listener);

    return () => globalThis.document.removeEventListener('keydown', listener);
  }, [isOpen, menu]);

  return { menuRef: setMenu, chosenItemRef };
}

function toMenuListener(menu: HTMLElement) {
  return (event: KeyboardEvent) => moveFocus(menu, event);
}

function moveFocus(menu: HTMLElement, event: KeyboardEvent): void {
  const items = toItems(menu);
  const current = items.findIndex(item => item === event.target);
  const next = toNextIndex(event.key, current, items.length);

  if (current >= 0 && next !== null) {
    event.preventDefault();
    items[next]?.focus();
  }
}

function toNextIndex(key: string, current: number, count: number): number | null {
  if (key === 'Home') {
    return 0;
  }

  if (key === 'End') {
    return count - 1;
  }

  const step = STEPS[key];

  if (step === undefined) {
    return null;
  }

  const next = current + step;
  return next < 0 || next >= count ? current : next;
}

const STEPS: Partial<Record<string, number>> = { ArrowDown: 1, ArrowUp: -1 };

function toItems(menu: HTMLElement): HTMLElement[] {
  return [...menu.querySelectorAll<HTMLElement>('[role="menuitem"]')];
}

function toHtmlElement(element: ViewElement | null): HTMLElement | null {
  return element as unknown as HTMLElement | null;
}
