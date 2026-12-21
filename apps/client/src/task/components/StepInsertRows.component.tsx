import { type StepInsertRow, toStepInsertRows } from '@run-my-day/core/task-editor';
import { StyleSheet, View } from 'react-native';

import { InsertLine } from '../../form/components/InsertLine.component';
import { spacing } from '../../theme/theme.domain';
import type { StepRowsContext, StepRowsProps } from '../step-list-row.domain';
import { StepGroupFrame } from './StepGroupFrame.component';
import { StepListRowView } from './StepListRowView.component';

export function StepInsertRows({ list }: StepRowsProps) {
  const { groups, steps, openGroupKeys } = list;
  const rows = toStepInsertRows({ groups, steps }, openGroupKeys);

  return (
    <View>
      {rows.map(row => (
        <InsertRow key={row.key} row={row} list={list} />
      ))}
    </View>
  );
}

function InsertRow({ row, list }: { row: StepInsertRow; list: StepRowsContext }) {
  if (row.type !== 'gap') {
    return <StepListRowView row={row} list={list} />;
  }

  const { groupKey } = row.place;
  const line = (
    <InsertLine label={row.label} onPress={() => list.stepActions.insertStep(row.place)} />
  );
  return groupKey === null ? (
    <View style={styles.spaced}>{line}</View>
  ) : (
    <StepGroupFrame part="middle" isSelected={false}>
      {line}
    </StepGroupFrame>
  );
}

const styles = StyleSheet.create({
  spaced: { paddingBottom: spacing.sm },
});
