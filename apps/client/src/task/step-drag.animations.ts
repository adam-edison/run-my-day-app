import { type SharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { DropSpot, RowDragValues } from './step-drop.domain';
import { toDropSpot, toSpaceAbove, toTopOf } from './step-drop.helpers';

const slideMilliseconds = 300;

export function followFinger(values: RowDragValues): DropSpot | null {
  'worklet';
  const { drag, spot, heldTop, offset, pageTarget, pageStart } = values;
  const dragged = drag.get();

  if (dragged === null) {
    return null;
  }

  const { startIndex, others } = dragged;
  const startTop = toTopOf(others, startIndex);
  const space = toSpaceAbove(others, startIndex);
  const held = heldTop.get();
  const top = held ?? startTop - space;
  const target = pageTarget.get();
  const slidDistance = held === null ? 0 : target - (pageStart.get() ?? target);
  const next = toDropSpot(dragged, top - slidDistance + space - startTop);
  offset.set(next.group.isAllowed ? next.top - top : space - slidDistance);
  spot.set(next);
  return next;
}

export function slideFrom(
  slide: SharedValue<number>,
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
