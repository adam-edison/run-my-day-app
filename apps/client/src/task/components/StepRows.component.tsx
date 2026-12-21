import { type StepListRow, toStepListRows } from '@run-my-day/core/task-editor';
import { StyleSheet, View } from 'react-native';
import Sortable from 'react-native-sortables';

import { useRowDrag } from '../hooks/use-row-drag.hook';
import type { StepRowsProps } from '../step-list-row.domain';
import { StepListRowView } from './StepListRowView.component';

export function StepRows({ list }: StepRowsProps) {
  const { groups, steps, openGroupKeys, canEditSteps, stepActions } = list;
  const { draggedKey, heldHeight, measureList, startRowDrag, endRowDrag } = useRowDrag(stepActions);
  const rows = toStepListRows({ groups, steps }, openGroupKeys);

  return (
    <View style={{ minHeight: heldHeight }} onLayout={measureList}>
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
        onDragStart={startRowDrag}
        onDragEnd={endRowDrag}
      />
    </View>
  );
}

function isInDraggedGroup(row: StepListRow, draggedKey: string | null): boolean {
  return row.type !== 'group' && row.groupKey !== null && row.groupKey === draggedKey;
}

const styles = StyleSheet.create({
  hiddenRow: { height: 1 },
});
