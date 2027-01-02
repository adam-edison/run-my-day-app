import type { DropRow, DropSpot, RowDrag } from './step-drop.domain';
import { toLowerSpot, toUpperSpot } from './step-drop-spots.helpers';
import { stepRowHeight } from './step-list-row.domain';

export function toTopOf(others: DropRow[], index: number): number {
  'worklet';
  return others.slice(0, index).reduce((top, row) => top + row.height, 0);
}

export function toSpaceAbove(others: DropRow[], index: number): number {
  'worklet';
  return others.slice(0, index).reduce((space, row) => space + row.space, 0);
}

export function toDropSpot(
  { startIndex, others }: Pick<RowDrag, 'startIndex' | 'others'>,
  distance: number
): DropSpot {
  'worklet';
  const top = toTopOf(others, startIndex);
  const center = top + stepRowHeight / 2 + distance;
  return distance > 0
    ? toLowerSpot(others, { index: startIndex, top }, center)
    : toUpperSpot(others, { index: startIndex, top }, center);
}

export function toOrderedKeys({ key, others, hiddenKeys }: RowDrag, index: number): string[] {
  'worklet';
  const keys = others.map(row => row.key);
  return [...keys.slice(0, index), key, ...hiddenKeys, ...keys.slice(index)];
}
