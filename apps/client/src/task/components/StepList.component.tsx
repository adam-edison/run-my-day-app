import { toTaskSummaryText } from '@run-my-day/core/task';
import { toGroupDeleteMessage, toSelectedStepDrafts } from '@run-my-day/core/task-editor';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { useScreenFooter } from '../../layout/hooks/use-screen-footer.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { StepListProps } from '../step.domain';
import { GroupDeleteConfirmation } from './GroupDeleteConfirmation.component';
import { StepInsertRows } from './StepInsertRows.component';
import { StepListBar } from './StepListBar.component';
import { StepListDialogs } from './StepListDialogs.component';
import { StepRows } from './StepRows.component';

export function StepList({
  steps,
  groups,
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
  const [loopGroupKey, setLoopGroupKey] = useState<string | null>(null);
  const [settingsStepKey, setSettingsStepKey] = useState<string | null>(null);
  const [doneStepKey, setDoneStepKey] = useState<string | null>(null);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const isSelecting = stepMode === 'selecting';
  const isInserting = stepMode === 'inserting';
  const canEditSteps = canEdit && stepMode === 'editing';
  const deleteMessage = toGroupDeleteMessage(groups, steps, selectedKeys);
  const rowProps = {
    onRenameStep: stepActions.renameStep,
    onOpenEstimate: setEstimateStepKey,
    onOpenLoopCount: setLoopStepKey,
    onOpenSettings: setSettingsStepKey,
    onOpenTimeSpent: setDoneStepKey,
    onMoveStep: stepActions.moveStep,
  };
  const list = {
    canEditSteps,
    canMarkDone: canMarkStepDone && stepMode === 'editing',
    isSelecting,
    selectedKeys,
    rowProps,
    stepActions,
  };
  const summaryGroups = groups.map(({ key, loopCount }) => ({ id: key, loopCount }));
  useScreenFooter(
    <>
      {toast}
      <StepListBar
        isSelecting={isSelecting}
        isInserting={isInserting}
        undoControls={undoControls}
        selectedSteps={toSelectedStepDrafts(steps, selectedKeys)}
        selectedGroupCount={groups.filter(group => selectedKeys.includes(group.key)).length}
        stepCount={steps.length}
        copiedStepCount={stepActions.copiedStepCount}
        canEdit={canEdit}
        canEditSteps={canEditSteps}
        actions={stepActions}
        onDelete={() =>
          deleteMessage === '' ? stepActions.deleteSelectedSteps() : setIsConfirmingDelete(true)
        }
      />
    </>
  );

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <ThemedText variant="label">Steps</ThemedText>
        <ThemedText variant="muted">{toTaskSummaryText(steps, summaryGroups)}</ThemedText>
      </View>
      <View role="list" aria-label="Steps">
        {isInserting ? (
          <StepInsertRows steps={steps} rowProps={rowProps} onInsert={stepActions.insertStep} />
        ) : (
          <StepRows steps={steps} groups={groups} list={list} onOpenGroupLoops={setLoopGroupKey} />
        )}
      </View>
      <FormErrorMessage message={stepsError} />
      <StepListDialogs
        steps={steps}
        stepActions={stepActions}
        estimateStepKey={estimateStepKey}
        loopStepKey={loopStepKey}
        loopGroupKey={loopGroupKey}
        settingsStepKey={settingsStepKey}
        doneStepKey={doneStepKey}
        onClose={() => {
          setEstimateStepKey(null);
          setLoopStepKey(null);
          setLoopGroupKey(null);
          setSettingsStepKey(null);
          setDoneStepKey(null);
        }}
      />
      <GroupDeleteConfirmation
        message={isConfirmingDelete ? deleteMessage : ''}
        onConfirm={() => {
          setIsConfirmingDelete(false);
          stepActions.deleteSelectedSteps();
        }}
        onCancel={() => setIsConfirmingDelete(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
});
