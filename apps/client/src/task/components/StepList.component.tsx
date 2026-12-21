import { toTaskSummaryText } from '@run-my-day/core/task';
import {
  isGroupingAllowed,
  isPasteAllowed,
  toCopiedItems,
  toGroupDeleteMessage,
  type StepPastePosition,
} from '@run-my-day/core/task-editor';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { useScreenFooter } from '../../layout/hooks/use-screen-footer.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import { useOpenGroups } from '../hooks/use-open-groups.hook';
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
  const { openGroupKeys, toggleGroupOpen } = useOpenGroups({ groups, steps });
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
  };
  const list = {
    groups,
    steps,
    openGroupKeys,
    isSortable: !isInserting,
    canEditSteps,
    canMarkDone: canMarkStepDone && stepMode === 'editing',
    isSelecting,
    selectedKeys,
    rowProps,
    stepActions,
    onToggleGroupOpen: toggleGroupOpen,
    onOpenGroupLoops: setLoopGroupKey,
  };
  const summaryGroups = groups.map(({ key, loopCount }) => ({ id: key, loopCount }));
  const draft = { groups, steps };
  const { copiedItems } = stepActions;
  const selection = {
    steps: steps.filter(step => selectedKeys.includes(step.key)),
    items: toCopiedItems(draft, selectedKeys),
    groupCount: groups.filter(group => selectedKeys.includes(group.key)).length,
    isAllSelected: selectedKeys.length === steps.length + groups.length,
    isGroupingAllowed: isGroupingAllowed(draft, selectedKeys),
    isPasteAllowed: (position: StepPastePosition) => isPasteAllowed(draft, copiedItems, position),
  };
  useScreenFooter(
    <>
      {toast}
      <StepListBar
        isSelecting={isSelecting}
        isInserting={isInserting}
        undoControls={undoControls}
        selection={selection}
        copiedItems={copiedItems}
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
        {isInserting ? <StepInsertRows list={list} /> : <StepRows list={list} />}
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
