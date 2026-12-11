import type { StepDraft } from '@run-my-day/core/task-editor';
import { toTaskEstimateText } from '@run-my-day/core/task';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Sortable from 'react-native-sortables';

import { Button } from '../../form/components/Button.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import { useStepSelection } from '../hooks/use-step-selection.hook';
import type { StepListProps } from '../task.domain';
import { StepEstimateDialog } from './StepEstimateDialog.component';
import { StepLoopCountDialog } from './StepLoopCountDialog.component';
import { StepRow } from './StepRow.component';
import { StepTimeSpentDialog } from './StepTimeSpentDialog.component';

export function StepList({
  steps,
  stepsError,
  canEdit,
  onAddStep,
  onRenameStep,
  onSave,
  onChangeStepEstimate,
  onChangeStepLoopCount,
  onMoveStep,
  onDeleteStep,
  onPasteSteps,
  onMarkStepDone,
}: StepListProps) {
  const [estimateStepKey, setEstimateStepKey] = useState<string | null>(null);
  const [loopStepKey, setLoopStepKey] = useState<string | null>(null);
  const [doneStepKey, setDoneStepKey] = useState<string | null>(null);
  const doneStep = steps.find(step => step.key === doneStepKey);
  const { selectedKeys, selectedSteps, copiedSteps, toggleSelected, copySelected } =
    useStepSelection(steps);
  const estimate = toTaskEstimateText(steps);
  const stepCount = toStepCount(steps.length);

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
              onOpenLoopCount={setLoopStepKey}
              onOpenTimeSpent={setDoneStepKey}
              onMoveStep={onMoveStep}
              onDeleteStep={onDeleteStep}
              isSelected={selectedKeys.includes(item.key)}
              onToggleSelected={toggleSelected}
              onPasteAfter={copiedSteps.length === 0 ? null : key => onPasteSteps(key, copiedSteps)}
            />
          )}
          onDragEnd={({ key, toIndex }) => onMoveStep(key, toIndex)}
        />
      </View>
      <FormErrorMessage message={stepsError} />
      {selectedSteps.length > 0 && (
        <Button
          title={`Copy ${toStepCount(selectedSteps.length)}`}
          variant="secondary"
          disabled={!canEdit}
          onPress={copySelected}
        />
      )}
      {copiedSteps.length > 0 && (
        <ThemedText variant="muted" aria-live="polite">
          {`${toStepCount(copiedSteps.length)} copied`}
        </ThemedText>
      )}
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
      {loopStepKey !== null && (
        <StepLoopCountDialog
          onChoose={loopCount => {
            onChangeStepLoopCount(loopStepKey, loopCount);
            setLoopStepKey(null);
          }}
          onClose={() => setLoopStepKey(null)}
        />
      )}
      {doneStep !== undefined && (
        <StepTimeSpentDialog
          stepTitle={doneStep.title}
          estimateSeconds={doneStep.estimateSeconds}
          onChoose={timeSpentSeconds => {
            onMarkStepDone(doneStep.key, timeSpentSeconds);
            setDoneStepKey(null);
          }}
          onClose={() => setDoneStepKey(null)}
        />
      )}
    </View>
  );
}

function toStepCount(count: number): string {
  return count === 1 ? '1 step' : `${count} steps`;
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
});
