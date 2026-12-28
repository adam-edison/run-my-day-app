import { type SortStrategyFactory, useCommonValuesContext } from 'react-native-sortables';

import { hiddenRowHeight, type LabelSortValues, type LabelSpot } from './label-spot.domain';
import { toMovedSpot, toPlacedKeys } from './label-spot.helpers';

export function createLabelSortStrategy(values: LabelSortValues): SortStrategyFactory {
  return function useLabelSortStrategy() {
    const { indexToKey } = useCommonValuesContext();

    return ({ activeIndex, activeKey, position }) => {
      'worklet';
      const { drag, start, spot, settleDistance } = values;
      const dragged = drag.get();
      const started = start.get();

      if (started?.id !== activeKey) {
        start.set({ id: activeKey, x: position.x, y: position.y });
        return undefined;
      }

      if (dragged?.id !== activeKey) {
        return undefined;
      }

      const keys = indexToKey.get();
      const above = keys.slice(0, activeIndex);
      const hiddenAbove = above.filter(key => dragged.hiddenIds.includes(key)).length;
      const down = position.y - started.y - hiddenAbove * hiddenRowHeight;
      const previous = spot.get();
      const next = toMovedSpot(dragged, previous, { down, right: position.x - started.x });

      if (next.spot.intoId !== null) {
        settleDistance.set(next.settleDistance);
      }

      if (!isSameSpot(previous, next.spot)) {
        spot.set(next.spot);
      }

      return next.spot.index === activeIndex - hiddenAbove
        ? undefined
        : toPlacedKeys(keys, activeKey, dragged.others[next.spot.index]?.id);
    };
  };
}

function isSameSpot(first: LabelSpot | null, second: LabelSpot): boolean {
  'worklet';
  return (
    first !== null &&
    first.heldIndex === second.heldIndex &&
    first.index === second.index &&
    first.level === second.level &&
    first.intoId === second.intoId &&
    first.isTooDeep === second.isTooDeep
  );
}
