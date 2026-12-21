import { type StepListRow, toStepListRows } from '@run-my-day/core/task-editor';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Sortable from 'react-native-sortables';

import type { StepRowsProps } from '../step-list-row.domain';
import { StepListRowView } from './StepListRowView.component';

export function StepRows({ list }: StepRowsProps) {
  const [draggedKey, setDraggedKey] = useState<string | null>(null);
  const { groups, steps, openGroupKeys, canEditSteps, stepActions } = list;
  const rows = toStepListRows({ groups, steps }, openGroupKeys);

  return (
    <Sortable.Grid
      columns={1}
      rowGap={0}
      data={rows}
      keyExtractor={(row: StepListRow) => row.key}
      customHandle
      dragActivationDelay={0}
      sortEnabled={canEditSteps}
      renderItem={({ item }) =>
        isInDraggedGroup(item, draggedKey) ? (
          <View style={styles.hiddenRow} />
        ) : (
          <StepListRowView row={item} list={list} />
        )
      }
      onDragStart={({ key }) => {
        setDraggedKey(key);
        stepActions.startDrag();
      }}
      onDragEnd={({ key, indexToKey }) => {
        setDraggedKey(null);
        stepActions.endDrag(key, indexToKey);
      }}
    />
  );
}

function isInDraggedGroup(row: StepListRow, draggedKey: string | null): boolean {
  return row.type !== 'group' && row.groupKey !== null && row.groupKey === draggedKey;
}

const styles = StyleSheet.create({
  hiddenRow: { height: 1 },
});
