import type { DropRow, DropSpot, DropStart } from './step-drop.domain';
import { stepRowHeight } from './step-list-row.domain';

export function toSpotBetween(others: DropRow[], { index, top }: DropStart): DropSpot {
  'worklet';
  const group = others[index]?.outside ?? { groupKey: null, level: 0, isAllowed: true };
  return { index, top, group, isLast: false };
}

export function toSpotInside(
  { isOpen, ...group }: NonNullable<DropRow['inside']>,
  { index, top }: DropStart
): DropSpot {
  'worklet';
  return { index: index + 1, top: top + stepRowHeight, group, isLast: !isOpen };
}
