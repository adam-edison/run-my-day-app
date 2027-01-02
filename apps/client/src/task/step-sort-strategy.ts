import { useAnimatedReaction } from 'react-native-reanimated';
import { type SortStrategyFactory, useCommonValuesContext } from 'react-native-sortables';
import { scheduleOnRN } from 'react-native-worklets';

import { followFinger } from './step-drag.animations';
import type { DropSpot, StepSortStrategySetup } from './step-drop.domain';
import { toOrderedKeys } from './step-drop.helpers';

export function createStepSortStrategy({
  values,
  pageOffset,
  onSpotChange,
}: StepSortStrategySetup): SortStrategyFactory {
  return function useStepSortStrategy() {
    const { activeAnimationProgress } = useCommonValuesContext();
    useAnimatedReaction(
      () => activeAnimationProgress.get() === 1,
      isScrolling => values.pageStart.set(isScrolling ? (pageOffset?.get() ?? 0) : null)
    );

    return ({ activeIndex, dimensions, position }) => {
      'worklet';
      const { drag, spot, heldTop } = values;
      const previous = spot.get();
      heldTop.set(position.y - dimensions.height / 2);
      const next = followFinger(values);
      const dragged = drag.get();

      if (next === null || dragged === null) {
        return undefined;
      }

      if (!isSameSpot(previous, next)) {
        scheduleOnRN(onSpotChange, next);
      }

      const index = next.group.isAllowed ? next.index : dragged.startIndex;
      return index === activeIndex ? undefined : toOrderedKeys(dragged, index);
    };
  };
}

function isSameSpot(first: DropSpot | null, second: DropSpot): boolean {
  'worklet';
  return (
    first !== null &&
    first.index === second.index &&
    first.top === second.top &&
    first.group.groupKey === second.group.groupKey
  );
}
