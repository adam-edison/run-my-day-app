import type { StepListRow } from '@run-my-day/core/task-editor';
import { useRef, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { useAnimatedReaction, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { DragEnd, StepRowsContext } from '../step-list-row.domain';
import { createStepSortStrategy } from '../step-sort-strategy';

export function useRowDrag(
  rows: StepListRow[],
  { openGroupKeys, stepActions: { startDrag, endDrag } }: StepRowsContext
) {
  const [draggedKey, setDraggedKey] = useState<string | null>(null);
  const [shownDropGroupKey, setShownDropGroupKey] = useState<string | null>(null);
  const [heldHeight, setHeldHeight] = useState(0);
  const [refusedDropCount, setRefusedDropCount] = useState(0);
  const listHeight = useRef(0);
  const hasStarted = useRef(false);
  const hasEndedBeforeStart = useRef(false);
  const groupKeyByRow = useSharedValue<Record<string, string>>({});
  const dropGroupKey = useSharedValue<string | null>(null);
  const [strategy] = useState(() => createStepSortStrategy({ groupKeyByRow, dropGroupKey }));
  useAnimatedReaction(
    () => dropGroupKey.get(),
    key => scheduleOnRN(setShownDropGroupKey, key)
  );

  return {
    strategy,
    draggedKey,
    dropGroupKey: draggedKey === null ? null : shownDropGroupKey,
    heldHeight,
    refusedDropCount,
    measureList(event: LayoutChangeEvent): void {
      listHeight.current = event.nativeEvent.layout.height;
    },
    startRowDrag({ key }: { key: string }): void {
      if (hasEndedBeforeStart.current) {
        hasEndedBeforeStart.current = false;
        return;
      }

      hasStarted.current = true;
      const groupKeys = toGroupKeyByRow(rows, key);
      groupKeyByRow.set(groupKeys);
      setHeldHeight(listHeight.current);
      setDraggedKey(key);
      startDrag();
    },
    endRowDrag({ key, indexToKey }: DragEnd): void {
      const groupKey = dropGroupKey.get();
      const isOpen = groupKey !== null && openGroupKeys.includes(groupKey);
      hasEndedBeforeStart.current = !hasStarted.current;
      hasStarted.current = false;
      dropGroupKey.set(null);
      setHeldHeight(0);
      setDraggedKey(null);
      const groupDrop = groupKey === null ? null : { groupKey, isOpen };

      if (!endDrag(key, indexToKey, groupDrop)) {
        setRefusedDropCount(count => count + 1);
      }
    },
  };
}

function toGroupKeyByRow(rows: StepListRow[], draggedKey: string): Record<string, string> {
  const otherRows = rows.filter(row => !row.outerGroupKeys.includes(draggedKey));
  const entries = otherRows.flatMap((row): [string, string][] => {
    if (row.type === 'group') {
      return [[row.key, row.key]];
    }

    return row.type === 'groupEnd' && row.isGroupEmpty && row.groupKey !== draggedKey
      ? [[row.key, row.groupKey]]
      : [];
  });
  return Object.fromEntries(entries);
}
