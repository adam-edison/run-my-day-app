import type { DraggedRow, DropSpot, OtherRow } from './step-drop.domain';
import { toLowerSpot, toUpperSpot } from './step-drop-spots.helpers';

export function toDropSpot(dragged: Omit<DraggedRow, 'top'>, others: OtherRow[]): DropSpot {
  'worklet';
  const top = others.slice(0, dragged.index).reduce((total, row) => total + row.height, 0);
  const lower = toLowerSpot({ ...dragged, top }, others);
  return lower.groupKey === null && lower.index === dragged.index
    ? toUpperSpot({ ...dragged, top }, others)
    : lower;
}
