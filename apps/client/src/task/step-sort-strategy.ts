import type { SortStrategyFactory } from 'react-native-sortables';
import { scheduleOnRN } from 'react-native-worklets';

import { followFinger } from './step-drag.animations';
import type { DropSpot, RowDragValues } from './step-drop.domain';
import { toOrderedKeys } from './step-drop.helpers';

export function createStepSortStrategy(
  values: RowDragValues,
  onSpotChange: (spot: DropSpot) => void
): SortStrategyFactory {
  return function useStepSortStrategy() {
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
