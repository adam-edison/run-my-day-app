import { toSelectedStepDrafts, type StepDraft } from '@run-my-day/core/task-editor';
import { toTaskSummaryText } from '@run-my-day/core/task';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Sortable from 'react-native-sortables';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { InsertLine } from '../../form/components/InsertLine.component';
import { useScreenFooter } from '../../layout/hooks/use-screen-footer.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { StepListProps } from '../task.domain';
import { StepEstimateDialog } from './StepEstimateDialog.component';
import { StepInsertBar } from './StepInsertBar.component';
import { StepLoopCountDialog } from './StepLoopCountDialog.component';
import { StepRow } from './StepRow.component';
import { StepSelectionBar } from './StepSelectionBar.component';
import { StepSettingsDialog } from './StepSettingsDialog.component';
import { StepTimeSpentDialog } from './StepTimeSpentDialog.component';
import { TaskEditorBar } from './TaskEditorBar.component';

export function StepList({
  steps,
  stepsError,
  canEdit,
  stepMode,
  canMarkStepDone,
  selectedKeys,
  stepActions,
  undoControls,
  toast,
}: StepListProps) {
  const [estimateStepKey, setEstimateStepKey] = useState<string | null>(null);
  const [loopStepKey, setLoopStepKey] = useState<string | null>(null);
  const [settingsStepKey, setSettingsStepKey] = useState<string | null>(null);
  const [doneStepKey, setDoneStepKey] = useState<string | null>(null);
  const doneStep = steps.find(step => step.key === doneStepKey);
  const settingsStep = steps.find(step => step.key === settingsStepKey);
  const settingsStepIndex = steps.findIndex(step => step.key === settingsStepKey);
  const isSelecting = stepMode === 'selecting';
  const isInserting = stepMode === 'inserting';
  const canEditSteps = canEdit && stepMode === 'editing';
  const rowProps = {
    onRenameStep: stepActions.renameStep,
    onOpenEstimate: setEstimateStepKey,
    onOpenLoopCount: setLoopStepKey,
    onOpenSettings: setSettingsStepKey,
    onOpenTimeSpent: setDoneStepKey,
    onMoveStep: stepActions.moveStep,
  };
  const bar = isSelecting ? (
    <StepSelectionBar
      undoControls={undoControls}
      selectedSteps={toSelectedStepDrafts(steps, selectedKeys)}
      stepCount={steps.length}
      copiedStepCount={stepActions.copiedStepCount}
      canEdit={canEdit}
      onSelectAll={stepActions.selectAll}
      onSelectNone={stepActions.selectNone}
      onCopy={stepActions.copySteps}
      onDelete={stepActions.deleteSelectedSteps}
      onPaste={stepActions.pasteSteps}
      onDone={stepActions.stopSelecting}
    />
  ) : isInserting ? (
    <StepInsertBar onCancel={stepActions.stopInserting} />
  ) : (
    <TaskEditorBar
      undoControls={undoControls}
      canEdit={canEditSteps}
      onAddStep={stepActions.addStep}
      onInsert={stepActions.startInserting}
      onSelect={stepActions.startSelecting}
    />
  );
  useScreenFooter(
    <>
      {toast}
      {bar}
    </>
  );

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <ThemedText variant="label">Steps</ThemedText>
        <ThemedText variant="muted">{toTaskSummaryText(steps)}</ThemedText>
      </View>
      <View role="list" aria-label="Steps">
        {isInserting ? (
          <View style={styles.rows}>
            <InsertLine
              label={`Insert a step before ${toStepName(steps[0], 0)}`}
              onPress={() => stepActions.insertStep(0)}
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
                  onPress={() => stepActions.insertStep(index + 1)}
                />
              </View>
            ))}
          </View>
        ) : (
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
                canMarkDone={canMarkStepDone && stepMode === 'editing'}
                {...rowProps}
                isSelected={selectedKeys.includes(item.key)}
                onToggleSelected={isSelecting ? stepActions.toggleStep : null}
              />
            )}
            onDragStart={stepActions.startDrag}
            onDragEnd={({ key, toIndex }) => stepActions.endDrag(key, toIndex)}
          />
        )}
      </View>
      <FormErrorMessage message={stepsError} />
      {estimateStepKey !== null && (
        <StepEstimateDialog
          onChoose={estimateSeconds => {
            stepActions.changeStepEstimate(estimateStepKey, estimateSeconds);
            setEstimateStepKey(null);
          }}
          onClose={() => setEstimateStepKey(null)}
        />
      )}
      {loopStepKey !== null && (
        <StepLoopCountDialog
          onChoose={loopCount => {
            stepActions.changeStepLoopCount(loopStepKey, loopCount);
            setLoopStepKey(null);
          }}
          onClose={() => setLoopStepKey(null)}
        />
      )}
      {settingsStep !== undefined && (
        <StepSettingsDialog
          name={settingsStep.title.trim() || `Step ${settingsStepIndex + 1}`}
          waitForDone={settingsStep.waitForDone}
          onChangeWaitForDone={waitForDone =>
            stepActions.changeStepWaitForDone(settingsStep.key, waitForDone)
          }
          onClose={() => setSettingsStepKey(null)}
        />
      )}
      {doneStep !== undefined && (
        <StepTimeSpentDialog
          stepTitle={doneStep.title}
          estimateSeconds={doneStep.estimateSeconds}
          onChoose={timeSpentSeconds => {
            stepActions.markStepDone(doneStep.key, timeSpentSeconds);
            setDoneStepKey(null);
          }}
          onClose={() => setDoneStepKey(null)}
        />
      )}
    </View>
  );
}

function toStepName(step: StepDraft | undefined, index: number): string {
  const title = step?.title.trim();
  return title ? title : `Step ${index + 1}`;
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  rows: { gap: spacing.sm },
});
