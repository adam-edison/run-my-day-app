import type { StepDraft } from '@run-my-day/core/task-editor';
import { StyleSheet, View } from 'react-native';

import { InsertLine } from '../../form/components/InsertLine.component';
import { spacing } from '../../theme/theme.domain';
import type { StepInsertRowsProps } from '../step.domain';
import { StepRow } from './StepRow.component';

export function StepInsertRows({ steps, rowProps, onInsert }: StepInsertRowsProps) {
  return (
    <View style={styles.rows}>
      <InsertLine
        label={`Insert a step before ${toStepName(steps[0], 0)}`}
        onPress={() => onInsert(0)}
      />
      {steps.map((step, index) => (
        <View key={step.key} style={styles.rows}>
          <StepRow
            step={step}
            index={index}
            stepCount={steps.length}
            canEdit={false}
            canMarkDone={false}
            {...rowProps}
            isSelected={false}
            onToggleSelected={null}
            isSortable={false}
          />
          <InsertLine
            label={
              index === steps.length - 1
                ? 'Insert a step at the end'
                : `Insert a step before ${toStepName(steps[index + 1], index + 1)}`
            }
            onPress={() => onInsert(index + 1)}
          />
        </View>
      ))}
    </View>
  );
}

function toStepName(step: StepDraft | undefined, index: number): string {
  const title = step?.title.trim();
  return title ? title : `Step ${index + 1}`;
}

const styles = StyleSheet.create({
  rows: { gap: spacing.sm },
});
