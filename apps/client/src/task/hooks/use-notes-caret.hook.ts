import type { NoteSource } from '@run-my-day/core/task-notes';
import { useState } from 'react';
import type { GestureResponderEvent, NativeTouchEvent } from 'react-native';

import type { CaretPoint, ScreenPoint } from '../notes.domain';

export function useNotesCaret(notes: string) {
  const [sources] = useState(() => new WeakMap<object, NoteSource>());

  return {
    sources,
    findCaret: (event: GestureResponderEvent) => findCaret(sources, event) ?? notes.length,
  };
}

function findCaret(
  sources: WeakMap<object, NoteSource>,
  event: GestureResponderEvent
): number | null {
  const screenPoint = toScreenPoint(event);
  const point = screenPoint === null ? null : readCaretPoint(screenPoint);
  return screenPoint === null || point === null ? null : toCaret(sources, point, screenPoint);
}

function toCaret(
  sources: WeakMap<object, NoteSource>,
  point: CaretPoint,
  screenPoint: ScreenPoint
): number | null {
  const element = toElement(point.node);
  const source = element === null ? undefined : sources.get(element);

  if (element === null || source === undefined || !isInside(element, screenPoint)) {
    return null;
  }

  const offset = point.node === element ? 0 : point.offset;
  return source.isSourceExact ? source.sourceOffset + offset : source.sourceOffset;
}

function toScreenPoint(event: GestureResponderEvent): ScreenPoint | null {
  const pointer = event.nativeEvent as NativeTouchEvent | undefined;
  const x = (pointer?.pageX ?? Number.NaN) - globalThis.scrollX;
  const y = (pointer?.pageY ?? Number.NaN) - globalThis.scrollY;
  return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
}

function readCaretPoint({ x, y }: ScreenPoint): CaretPoint | null {
  const { document } = globalThis;

  if (typeof document.caretPositionFromPoint !== 'function') {
    return null;
  }

  const position = document.caretPositionFromPoint(x, y);
  return position === null ? null : { node: position.offsetNode, offset: position.offset };
}

function toElement(node: Node): Element | null {
  return node instanceof Element ? node : node.parentElement;
}

function isInside(element: Element, { x, y }: ScreenPoint): boolean {
  const rects = element.getClientRects();
  const boxes = Array.from(rects);
  return boxes.some(box => x >= box.left && x <= box.right && y >= box.top && y <= box.bottom);
}
