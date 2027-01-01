import type { StepListRow } from '@run-my-day/core/task-editor';
import { useContext, useLayoutEffect, useRef, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { PageScrollOffsetContext } from '../../layout/page-scroll.context';
import { followFinger } from '../step-drag.animations';
import { toRowDrag } from '../step-drag-rows.helpers';
import type { DraggedRow, DropSpot, RowDrag } from '../step-drop.domain';
import { toDropSpot, toSpaceAbove } from '../step-drop.helpers';
import type { StepRowsContext } from '../step-list-row.domain';
import { createStepSortStrategy } from '../step-sort-strategy';
import { usePageSlide } from './use-page-slide.hook';

export function useRowDrag(rows: StepListRow[], list: StepRowsContext) {
  const { startDrag, stopDrag, endDrag } = list.stepActions;
  const [shownDrag, setShownDrag] = useState<RowDrag | null>(null);
  const [shownSpot, setShownSpot] = useState<DropSpot | null>(null);
  const [refusedDropCount, setRefusedDropCount] = useState(0);
  const [listHeight, setListHeight] = useState(0);
  const hasStarted = useRef(false);
  const hasEndedBeforeStart = useRef(false);
  const landedSpace = useRef(0);
  const [heldHeight, setHeldHeight] = useState(0);
  const pageOffset = useContext(PageScrollOffsetContext);
  const { slide, pageTarget, isSliding, slidePage } = usePageSlide();
  const isHeightHeld = shownDrag !== null || isSliding;
  const drag = useSharedValue<RowDrag | null>(null);
  const spot = useSharedValue<DropSpot | null>(null);
  const heldTop = useSharedValue<number | null>(null);
  const offset = useSharedValue(0);
  const pageStart = useSharedValue<number | null>(null);
  const [values] = useState(() => ({ drag, spot, heldTop, offset, pageTarget, pageStart }));
  const [strategy] = useState(() =>
    createStepSortStrategy({ values, pageOffset, onSpotChange: setShownSpot })
  );

  useLayoutEffect(() => {
    if (shownDrag === null) {
      return undefined;
    }

    const space = toSpaceAbove(shownDrag.others, shownDrag.startIndex);
    landedSpace.current = space;
    slidePage(space);
    scheduleOnUI(() => {
      'worklet';
      values.drag.set(shownDrag);
      const followed = followFinger(values);
      scheduleOnRN(setShownSpot, followed);
    });
    return () => slidePage(-landedSpace.current);
  }, [shownDrag, slidePage, values]);

  return {
    strategy,
    dragged: toDraggedRow(shownDrag, shownSpot),
    hiddenKeys: shownDrag?.hiddenKeys ?? [],
    motion: { offset, slide },
    minHeight: isHeightHeld ? heldHeight : 0,
    refusedDropCount,
    measureList(event: LayoutChangeEvent): void {
      if (!isHeightHeld) {
        setListHeight(event.nativeEvent.layout.height);
      }
    },
    startRowDrag({ key }: { key: string }): void {
      if (hasEndedBeforeStart.current) {
        hasEndedBeforeStart.current = false;
        return;
      }

      hasStarted.current = true;
      const started = toRowDrag(rows, list, key);
      const firstSpot = toDropSpot(started, 0);
      setHeldHeight(listHeight + toSpaceAbove(started.others, started.others.length));
      setShownDrag(started);
      setShownSpot(firstSpot);
      startDrag();
    },
    endRowDrag({ key }: { key: string }): void {
      const landed = values.spot.get();
      const { others } = values.drag.get() ?? { others: [] };
      hasEndedBeforeStart.current = !hasStarted.current;
      hasStarted.current = false;
      values.drag.set(null);
      values.spot.set(null);
      values.heldTop.set(null);
      values.offset.set(0);
      setShownDrag(null);
      setShownSpot(null);

      if (landed === null) {
        stopDrag();
        return;
      }

      const { index, group, isLast } = landed;
      const aboveKeys = others.slice(0, index).map(row => row.key);
      const landing = group.isAllowed ? { groupKey: group.groupKey, aboveKeys, isLast } : null;

      if (endDrag(key, landing)) {
        landedSpace.current = toSpaceAbove(others, index);
      } else {
        setRefusedDropCount(count => count + 1);
      }
    },
  };
}

function toDraggedRow(drag: RowDrag | null, spot: DropSpot | null): DraggedRow | null {
  return drag === null || spot === null
    ? null
    : { key: drag.key, target: spot.group.isAllowed ? spot.group : null };
}
