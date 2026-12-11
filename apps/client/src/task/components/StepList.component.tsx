import type { StepDraft } from '@run-my-day/core/task-editor';
import { toTaskEstimateText } from '@run-my-day/core/task-estimate';
import { StyleSheet, View } from 'react-native';
import Sortable from 'react-native-sortables';

import { Button } from '../../form/components/Button.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { StepListProps } from '../task.domain';
import { StepRow } from './StepRow.component';

export function StepList({
  steps,
  stepsError,
  canEdit,
  onAddStep,
  onRenameStep,
  onMoveStep,
  onDeleteStep,
}: StepListProps) {
  const estimate = toTaskEstimateText(steps);
  const stepCount = steps.length === 1 ? '1 step' : `${steps.length} steps`;

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <ThemedText variant="label">Steps</ThemedText>
        <ThemedText variant="muted">{`${stepCount} · Estimate ${estimate}`}</ThemedText>
      </View>
      <View role="list" aria-label="Steps">
        <Sortable.Grid
          columns={1}
          rowGap={spacing.sm}
          data={steps}
          keyExtractor={(step: StepDraft) => step.key}
          customHandle
          sortEnabled={canEdit}
          renderItem={({ item, index }) => (
            <StepRow
              step={item}
              index={index}
              stepCount={steps.length}
              canEdit={canEdit}
              onRenameStep={onRenameStep}
              onMoveStep={onMoveStep}
              onDeleteStep={onDeleteStep}
            />
          )}
          onDragEnd={({ fromIndex, toIndex }) => {
            const step = steps[fromIndex];

            if (step !== undefined) {
              onMoveStep(step.key, toIndex);
            }
          }}
        />
      </View>
      <FormErrorMessage message={stepsError} />
      <Button title="Add step" disabled={!canEdit} onPress={onAddStep} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
});
