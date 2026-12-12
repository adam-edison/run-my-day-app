import { toSelectedStepDrafts, type StepDraft } from '@run-my-day/core/task-editor';
import { toTaskEstimateText } from '@run-my-day/core/task';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Sortable from 'react-native-sortables';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { useScreenFooter } from '../../layout/hooks/use-screen-footer.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { StepListProps } from '../task.domain';
import { DeleteStepsConfirmation } from './DeleteStepsConfirmation.component';
import { StepEstimateDialog } from './StepEstimateDialog.component';
import { StepRow } from './StepRow.component';
import { StepSelectionBar } from './StepSelectionBar.component';
import { TaskEditorBar } from './TaskEditorBar.component';

export function StepList({
  steps,
  stepsError,
  canEdit,
  isSaving,
  onSave,
  stepMode,
  selectedKeys,
  stepActions,
}: StepListProps) {
  const [estimateStepKey, setEstimateStepKey] = useState<string | null>(null);
  const isSelecting = stepMode === 'selecting' || stepMode === 'confirmingStepDelete';
  const canEditSteps = canEdit && stepMode === 'editing';
  const selectedSteps = toSelectedStepDrafts(steps, selectedKeys);
  const estimate = toTaskEstimateText(steps);
  const stepCount = toStepCount(steps.length);
  useScreenFooter(
    isSelecting ? (
      <StepSelectionBar
        selectedSteps={selectedSteps}
        copiedStepCount={stepActions.copiedStepCount}
        canEdit={canEdit}
        onSelectAll={stepActions.selectAll}
        onSelectNone={stepActions.selectNone}
        onCopy={stepActions.copySteps}
        onDelete={stepActions.requestStepsDelete}
        onPaste={stepActions.pasteSteps}
        onDone={stepActions.stopSelecting}
      />
    ) : (
      <TaskEditorBar
        canEdit={canEditSteps}
        isSaving={isSaving}
        onAddStep={stepActions.addStep}
        onSelect={stepActions.startSelecting}
        onSave={onSave}
      />
    )
  );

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
          sortEnabled={canEditSteps}
          renderItem={({ item, index }) => (
            <StepRow
              step={item}
              index={index}
              stepCount={steps.length}
              canEdit={canEditSteps}
              onRenameStep={stepActions.renameStep}
              onSave={onSave}
              onOpenEstimate={setEstimateStepKey}
              onMoveStep={stepActions.moveStep}
              isSelected={selectedKeys.includes(item.key)}
              onToggleSelected={isSelecting ? stepActions.toggleStep : null}
            />
          )}
          onDragStart={stepActions.startDrag}
          onDragEnd={({ key, toIndex }) => stepActions.endDrag(key, toIndex)}
        />
      </View>
      <FormErrorMessage message={stepsError} />
      <DeleteStepsConfirmation
        stepCount={selectedSteps.length}
        isOpen={stepMode === 'confirmingStepDelete'}
        onConfirm={stepActions.confirmStepsDelete}
        onCancel={stepActions.cancelStepsDelete}
      />
      {estimateStepKey !== null && (
        <StepEstimateDialog
          onChoose={estimateSeconds => {
            stepActions.changeStepEstimate(estimateStepKey, estimateSeconds);
            setEstimateStepKey(null);
          }}
          onClose={() => setEstimateStepKey(null)}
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
