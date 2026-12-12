import type { StepDraft } from '@run-my-day/core/task-editor';
import { toTaskEstimateText } from '@run-my-day/core/task';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Sortable from 'react-native-sortables';

import { Button } from '../../form/components/Button.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import { useScreenFooter } from '../../layout/hooks/use-screen-footer.hook';
import { useStepSelection } from '../hooks/use-step-selection.hook';
import type { StepListProps } from '../task.domain';
import { StepEstimateDialog } from './StepEstimateDialog.component';
import { StepRow } from './StepRow.component';
import { StepSelectionBar } from './StepSelectionBar.component';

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
  onPasteSteps,
}: StepListProps) {
  const [estimateStepKey, setEstimateStepKey] = useState<string | null>(null);
  const {
    isSelecting,
    selectedKeys,
    selectedSteps,
    copiedSteps,
    startSelecting,
    stopSelecting,
    toggleSelected,
    copySelected,
    clearSelection,
  } = useStepSelection(steps);
  const estimate = toTaskEstimateText(steps);
  const stepCount = toStepCount(steps.length);
  useScreenFooter(
    isSelecting ? (
      <StepSelectionBar
        selectedSteps={selectedSteps}
        copiedStepCount={copiedSteps.length}
        canEdit={canEdit}
        onCopy={copySelected}
        onPaste={position => {
          onPasteSteps(position, copiedSteps);
          clearSelection();
        }}
        onDone={stopSelecting}
      />
    ) : null
  );

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <ThemedText variant="label">Steps</ThemedText>
        <ThemedText variant="muted">{`${stepCount} · ${estimate}`}</ThemedText>
      </View>
      {!isSelecting && (
        <Button
          title="Select steps"
          variant="secondary"
          disabled={!canEdit}
          onPress={startSelecting}
        />
      )}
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
              isSelected={selectedKeys.includes(item.key)}
              onToggleSelected={isSelecting ? toggleSelected : null}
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

function toStepCount(count: number): string {
  return count === 1 ? '1 step' : `${count} steps`;
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
});
