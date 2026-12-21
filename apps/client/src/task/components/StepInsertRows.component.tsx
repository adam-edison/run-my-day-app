import { type StepListGapRow, toStepInsertRows } from '@run-my-day/core/task-editor';
import { StyleSheet, View } from 'react-native';

import { InsertLine } from '../../form/components/InsertLine.component';
import { spacing } from '../../theme/theme.domain';
import {
  GROUP_BORDER_WIDTH,
  type StepRowsContext,
  type StepRowsProps,
} from '../step-list-row.domain';
import { StepListRowView } from './StepListRowView.component';

const LINE_HEIGHT = 44;

export function StepInsertRows({ list }: StepRowsProps) {
  const { groups, steps, openGroupKeys } = list;
  const rows = toStepInsertRows({ groups, steps }, openGroupKeys);

  return (
    <View>
      {rows.map(row =>
        row.type === 'gap' ? (
          <GapLine key={row.key} row={row} list={list} />
        ) : (
          <StepListRowView key={row.key} row={row} list={list} />
        )
      )}
    </View>
  );
}

function GapLine({ row, list }: { row: StepListGapRow; list: StepRowsContext }) {
  const isInGroup = row.place.groupKey !== null;

  return (
    <View style={styles.gap}>
      <View style={[styles.line, isInGroup ? styles.groupLine : styles.outerLine]}>
        <InsertLine label={row.label} onPress={() => list.stepActions.insertStep(row.place)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { height: 0, zIndex: 1 },
  line: { position: 'absolute' },
  outerLine: { top: -(spacing.sm + LINE_HEIGHT) / 2, left: 0, right: 0 },
  groupLine: {
    top: -(spacing.xs + LINE_HEIGHT) / 2,
    left: GROUP_BORDER_WIDTH * 2 + spacing.md + spacing.sm,
    right: GROUP_BORDER_WIDTH + spacing.xs,
  },
});
