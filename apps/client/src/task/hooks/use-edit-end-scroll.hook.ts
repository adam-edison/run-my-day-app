import type { NoteSource } from '@run-my-day/core/task-notes';
import { type ComponentRef, useEffect, useRef } from 'react';
import { Platform, type View } from 'react-native';

import { scrollToBox } from '../../form/scroll-to-box';

const controls = 'a, button, input, textarea, [role="button"], [role="link"], [role="tab"]';

export function useEditEndScroll(sources: WeakMap<object, NoteSource>, editEnd: number | null) {
  const regionRef = useRef<ComponentRef<typeof View>>(null);

  useEffect(() => {
    const region: unknown = regionRef.current;
    const listening = new AbortController();

    if (editEnd !== null && Platform.OS === 'web' && region instanceof HTMLElement) {
      runAfterPress(() => scrollToEditEnd(region, sources, editEnd), listening.signal);
    }

    return () => listening.abort();
  }, [sources, editEnd]);

  return regionRef;
}

function runAfterPress(run: () => void, signal: AbortSignal): void {
  const isPressing = document.documentElement.matches(':active');

  if (!isPressing) {
    run();
    return;
  }

  document.addEventListener(
    'mouseup',
    ({ target }) => {
      if (!isControl(target)) {
        requestAnimationFrame(run);
      }
    },
    { once: true, signal }
  );
}

function scrollToEditEnd(
  region: HTMLElement,
  sources: WeakMap<object, NoteSource>,
  editEnd: number
): void {
  const elements = region.querySelectorAll<HTMLElement>('*');
  const parts = Array.from(elements).flatMap(element => {
    const source = sources.get(element);
    return source === undefined ? [] : [{ element, source }];
  });
  const startedParts = parts.filter(({ source }) => source.sourceOffset <= editEnd);
  const part = startedParts.at(-1) ?? parts[0];

  if (part !== undefined && region.isConnected && !isControl(document.activeElement)) {
    const offset = part.source.isSourceExact ? editEnd - part.source.sourceOffset : 0;
    const box = readBoxAt(part.element, offset);
    scrollToBox(box, region.parentElement);
  }
}

function readBoxAt(element: HTMLElement, offset: number): DOMRect {
  const text = element.firstChild;
  const range = document.createRange();

  if (!(text instanceof Text)) {
    return element.getBoundingClientRect();
  }

  const positionBeforeEnd = Math.min(offset, text.length);
  const position = Math.max(0, positionBeforeEnd);
  range.setStart(text, position);
  return range.getClientRects()[0] ?? element.getBoundingClientRect();
}

function isControl(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(controls) !== null;
}
