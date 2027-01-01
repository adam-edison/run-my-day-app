import { withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { DropSpot, RowDragValues } from './step-drop.domain';
import { toDropSpot, toSpaceAbove, toTopOf } from './step-drop.helpers';

const slideMilliseconds = 300;

export function followFinger({ drag, spot, heldTop, offset }: RowDragValues): DropSpot | null {
  'worklet';
  const dragged = drag.get();

  if (dragged === null) {
    return null;
  }

  const { startIndex, others } = dragged;
  const startTop = toTopOf(others, startIndex);
  const space = toSpaceAbove(others, startIndex);
  const top = heldTop.get() ?? startTop - space;
  const next = toDropSpot(dragged, top + space - startTop);
  offset.set(next.group.isAllowed ? next.top - top : space);
  spot.set(next);
  return next;
}

export function slideFrom(
  slide: RowDragValues['slide'],
  distance: number,
  onSettled: () => void
): void {
  'worklet';
  const settled = withTiming(0, { duration: slideMilliseconds }, isFinished => {
    if (isFinished) {
      scheduleOnRN(onSettled);
    }
  });
  slide.set(distance);
  slide.set(settled);
}
