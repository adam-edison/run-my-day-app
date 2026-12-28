import { useRef, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { useAnimatedReaction, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { createLabelSortStrategy } from '../label-sort-strategy';
import type { DragStart, LabelDrag, LabelSpot } from '../label-spot.domain';
import type { LabelDragInput } from '../label.domain';
import { toDeepestLevel, toHiddenIds, toSpotRows } from '../label-rows.helpers';

const settleMilliseconds = 150;

const dropMilliseconds = 300;

export function useLabelDrag({ rows, labels, rowHeight, onDrop }: LabelDragInput) {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [shownSpot, setShownSpot] = useState<LabelSpot | null>(null);
  const [heldHeight, setHeldHeight] = useState(0);
  const listHeight = useRef(0);
  const drag = useSharedValue<LabelDrag | null>(null);
  const start = useSharedValue<DragStart | null>(null);
  const spot = useSharedValue<LabelSpot | null>(null);
  const settleDistance = useSharedValue(0);
  const settleShare = useSharedValue(0);
  const settledId = useSharedValue<string | null>(null);
  const [strategy] = useState(() => createLabelSortStrategy({ drag, start, spot, settleDistance }));
  useAnimatedReaction(
    () => spot.get(),
    next => {
      const isInto = next !== null && next.intoId !== null;
      const settled = withTiming(isInto ? 1 : 0, {
        duration: next === null ? dropMilliseconds : settleMilliseconds,
      });
      settleShare.set(settled);
      scheduleOnRN(setShownSpot, next);
    }
  );

  return {
    strategy,
    draggedId,
    spot: draggedId === null ? null : shownSpot,
    heldHeight,
    settle: { id: settledId, share: settleShare, distance: settleDistance },
    hiddenIds: draggedId === null ? [] : toHiddenIds(labels, draggedId),
    measureList(event: LayoutChangeEvent): void {
      listHeight.current = event.nativeEvent.layout.height;
    },
    startDrag({ key }: { key: string }): void {
      const row = rows.find(({ label }) => label.id === key);

      if (row === undefined) {
        return;
      }

      const others = toSpotRows(rows, labels, key);
      drag.set({
        id: key,
        height: rowHeight,
        level: row.level,
        deepestLevel: toDeepestLevel(labels, row.label),
        startIndex: rows.indexOf(row),
        others,
        hiddenIds: toHiddenIds(labels, key),
      });
      settledId.set(key);
      setHeldHeight(listHeight.current);
      setDraggedId(key);
    },
    endDrag({ key }: { key: string }): void {
      const dropped = spot.get();
      drag.set(null);
      start.set(null);
      spot.set(null);
      setHeldHeight(0);
      setDraggedId(null);

      if (dropped !== null) {
        onDrop(key, dropped);
      }
    },
  };
}
