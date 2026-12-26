import { type SortStrategyFactory, useCommonValuesContext } from 'react-native-sortables';

import type { StepSortValues } from './step-drop.domain';
import { toDropSpot } from './step-drop.helpers';

export function createStepSortStrategy({
  groupKeyByRow,
  dropGroupKey,
}: StepSortValues): SortStrategyFactory {
  return function useStepSortStrategy() {
    const { indexToKey, itemHeights } = useCommonValuesContext();

    return ({ activeIndex, activeKey, dimensions, position }) => {
      'worklet';
      const heights = itemHeights.get();
      const groupKeys = groupKeyByRow.get();
      const otherKeys = indexToKey.get().filter(key => key !== activeKey);
      const others = otherKeys.map(key => ({
        height: (typeof heights === 'number' ? heights : heights?.[key]) ?? 0,
        groupKey: groupKeys[key] ?? null,
      }));
      const dragged = { index: activeIndex, height: dimensions.height, center: position.y };
      const spot = toDropSpot(dragged, others);

      if (dropGroupKey.get() !== spot.groupKey) {
        dropGroupKey.set(spot.groupKey);
      }

      return spot.index === activeIndex
        ? undefined
        : [...otherKeys.slice(0, spot.index), activeKey, ...otherKeys.slice(spot.index)];
    };
  };
}
