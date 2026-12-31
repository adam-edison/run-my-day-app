import { withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import {
  dragAnimationMilliseconds,
  noDraggedIndex,
  type PageListDragValues,
  type PageListRows,
} from './page-list-drag.domain';
import { toTargetIndex } from './page-list-drag.helpers';

export const dragTiming = { duration: dragAnimationMilliseconds };

const liftedScale = 1.1;

export function isFollowingPointer({ fromIndex, isDropping }: PageListDragValues): boolean {
  'worklet';
  return fromIndex.get() !== noDraggedIndex && !isDropping.get();
}

export function isRowLiftable(
  { scrollOffset, fromIndex }: PageListDragValues,
  { headerHeight, itemHeight, itemCount, fixedIndexes }: PageListRows,
  pointerY: number
): boolean {
  'worklet';
  const contentY = pointerY + scrollOffset.get() - headerHeight;
  const isOnRow = contentY >= 0 && contentY < itemCount * itemHeight;
  const row = Math.floor(contentY / itemHeight);
  const isOnFixedRow = fixedIndexes.includes(row);
  return fromIndex.get() === noDraggedIndex && isOnRow && !isOnFixedRow;
}

export function followPointer(
  values: PageListDragValues,
  { headerHeight, itemHeight, itemCount }: PageListRows,
  pointerY: number
): void {
  'worklet';
  const liftedTop = pointerY - values.grabbedY.get();
  const rowTop = liftedTop + values.scrollOffset.get() - headerHeight;
  const index = toTargetIndex({ rowTop, itemHeight, itemCount });
  values.pointerY.set(pointerY);
  values.liftedTop.set(liftedTop);
  values.toIndex.set(index);
}

export function liftRow(values: PageListDragValues, rows: PageListRows, pointerY: number): void {
  'worklet';
  const contentY = pointerY + values.scrollOffset.get() - rows.headerHeight;
  const index = Math.floor(contentY / rows.itemHeight);
  const growing = withTiming(liftedScale, dragTiming);
  values.grabbedY.set(contentY - index * rows.itemHeight);
  values.fromIndex.set(index);
  values.scale.set(growing);
  followPointer(values, rows, pointerY);
}

export function dropRow(
  values: PageListDragValues,
  { headerHeight, itemHeight }: PageListRows,
  onDropped: (index: number) => void
): void {
  'worklet';
  const index = values.toIndex.get();
  const restingTop = headerHeight + index * itemHeight - values.scrollOffset.get();
  const shrinking = withTiming(1, dragTiming);
  const landing = withTiming(restingTop, dragTiming, () => {
    'worklet';
    scheduleOnRN(onDropped, index);
  });
  values.isDropping.set(true);
  values.scale.set(shrinking);
  values.liftedTop.set(landing);
}
