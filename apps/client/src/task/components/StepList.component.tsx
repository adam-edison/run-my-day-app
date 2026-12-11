import type { StepDraft } from '@run-my-day/core/task-editor';
import { toTaskEstimateText } from '@run-my-day/core/task';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Sortable from 'react-native-sortables';

import { Button } from '../../form/components/Button.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { StepListProps } from '../task.domain';
import { StepEstimateDialog } from './StepEstimateDialog.component';
import { StepRow } from './StepRow.component';

export function StepList({
  steps,
  stepsError,
  canEdit,
  onAddStep,
  onRenameStep,
  onSave,
  onChangeStepEstimate,
  onMoveStep,
  onDeleteStep,
}: StepListProps) {
  const [estimateStepKey, setEstimateStepKey] = useState<string | null>(null);
  const estimate = toTaskEstimateText(steps);
  const stepCount = steps.length === 1 ? '1 step' : `${steps.length} steps`;

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <ThemedText variant="label">Steps</ThemedText>
        <ThemedText variant="muted">{`${stepCount} · ${estimate}`}</ThemedText>
      </View>
      <View role="list" aria-label="Steps">
        <Sortable.Grid
          columns={1}
          rowGap={spacing.sm}
          data={steps}
          keyExtractor={(step: StepDraft) => step.key}
          customHandle
          dragActivationDelay={0}
          sortEnabled={canEdit}
          renderItem={({ item, index }) => (
            <StepRow
              step={item}
              index={index}
              stepCount={steps.length}
              canEdit={canEdit}
              onRenameStep={onRenameStep}
              onSave={onSave}
              onOpenEstimate={setEstimateStepKey}
              onMoveStep={onMoveStep}
              onDeleteStep={onDeleteStep}
            />
          )}
          onDragEnd={({ key, toIndex }) => onMoveStep(key, toIndex)}
        />
      </View>
      <FormErrorMessage message={stepsError} />
      <Button title="Add step" disabled={!canEdit} onPress={onAddStep} />
      {estimateStepKey !== null && (
        <StepEstimateDialog
          onChoose={estimateSeconds => {
            onChangeStepEstimate(estimateStepKey, estimateSeconds);
            setEstimateStepKey(null);
          }}
          onClose={() => setEstimateStepKey(null)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
});
