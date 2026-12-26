import { clamp } from './clamp.helpers';
import {
  edgeScrollZoneHeight,
  type EdgeScrollInput,
  maxEdgeScrollSpeed,
  type TargetIndexInput,
} from './page-list-drag.domain';

export function toTargetIndex({ rowTop, itemHeight, itemCount }: TargetIndexInput): number {
  'worklet';
  const index = Math.round(rowTop / itemHeight);
  return clamp(index, 0, itemCount - 1);
}

export function toRowShift(index: number, fromIndex: number, toIndex: number): number {
  'worklet';
  if (index > fromIndex && index <= toIndex) {
    return -1;
  }

  return index < fromIndex && index >= toIndex ? 1 : 0;
}

export function toEdgeScrollSpeed(pointerY: number, viewportHeight: number): number {
  'worklet';
  const depthAbove = clamp(edgeScrollZoneHeight - pointerY, 0, edgeScrollZoneHeight);
  const zoneTop = viewportHeight - edgeScrollZoneHeight;
  const depthBelow = clamp(pointerY - zoneTop, 0, edgeScrollZoneHeight);
  return ((depthBelow - depthAbove) / edgeScrollZoneHeight) * maxEdgeScrollSpeed;
}

export function toEdgeScrollOffset({
  scrollOffset,
  pointerY,
  viewportHeight,
  contentHeight,
  elapsedMilliseconds,
}: EdgeScrollInput): number {
  'worklet';
  const speed = toEdgeScrollSpeed(pointerY, viewportHeight);
  const lastOffset = Math.max(contentHeight - viewportHeight, 0);
  const offset = scrollOffset + (speed * elapsedMilliseconds) / 1000;
  return clamp(offset, 0, lastOffset);
}

export function toItemsDuringDrag<Item>(
  itemsAtStart: Item[] | null,
  data: Item[],
  toKey: (item: Item) => string
): Item[] {
  if (itemsAtStart === null) {
    return data;
  }

  const keys = data.map(toKey);
  const hasOnlyMoreItems = itemsAtStart.every((item, index) => toKey(item) === keys[index]);
  return hasOnlyMoreItems ? data : itemsAtStart;
}
