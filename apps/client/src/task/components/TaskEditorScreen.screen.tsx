import type { TaskEditorRejection, UnconfirmedTaskChange } from '@run-my-day/core/task-editor';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { Card } from '../../layout/components/Card.component';
import { DeleteConfirmation } from '../../layout/components/DeleteConfirmation.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { TaskComments } from '../../task-comment/components/TaskComments.component';
import { useTaskEditor } from '../hooks/use-task-editor.hook';
import { spacing } from '../../theme/theme.domain';
import type { TaskEditorScreenProps } from '../task.domain';
import { LeaveTaskConfirmation } from './LeaveTaskConfirmation.component';
import { TaskEditorForm } from './TaskEditorForm.component';

const rejectionMessages: Record<TaskEditorRejection, string> = {
  invalidTitle: 'The server rejected this title. Edit it and try again.',
  unauthorized: 'Your session has expired. Sign out and sign in again to edit this task.',
  forbidden: 'You do not have permission to edit this task.',
  notFound: 'This task could not be found.',
};

const unconfirmedErrors: Record<UnconfirmedTaskChange, string> = {
  save: 'The server did not confirm your changes. Save again to make sure they are kept.',
  stepDone: 'The server did not confirm that the step is done. Open the task again to check.',
  delete: 'The server did not confirm the deletion. See whether your task list still has it.',
};

export function TaskEditorScreen({ id, onDone }: TaskEditorScreenProps) {
  const {
    state,
    hasChanges,
    retryLoad,
    changeTitle,
    changeStatus,
    changePriority,
    markStepDone,
    addStep,
    renameStep,
    changeStepEstimate,
    changeStepLoopCount,
    moveStep,
    deleteStep,
    pasteSteps,
    groupSteps,
    renameGroup,
    changeGroupLoopCount,
    ungroup,
    dropStep,
    moveGroup,
    saveTask,
    requestLeave,
    cancelLeave,
    discardChanges,
    requestDelete,
    cancelDelete,
    confirmDelete,
  } = useTaskEditor(id, onDone);
  const [hasCommentDraft, setHasCommentDraft] = useState(false);
  const {
    phase,
    title,
    status,
    priority,
    steps,
    groups,
    titleError,
    stepsError,
    rejection,
    unconfirmedChange,
  } = state;

  if (phase === 'loading') {
    return <ThemedText aria-live="polite">Loading your task…</ThemedText>;
  }

  if (phase === 'loadFailed') {
    return (
      <View style={styles.form}>
        <FormErrorMessage message={toLoadErrorMessage(rejection)} />
        {rejection === null && <Button title="Try again" onPress={retryLoad} />}
        <Button title="Back to tasks" onPress={onDone} />
      </View>
    );
  }

  if (phase === 'done') {
    return null;
  }

  const isSaving = phase === 'saving';
  const isMarkingStepDone = phase === 'markingStepDone';
  const isDeleting = phase === 'deleting';
  const isDeleteOpen = phase === 'confirmingDelete' || isDeleting;
  const isLeaveOpen = phase === 'confirmingLeave';
  const canEdit = !isSaving && !isMarkingStepDone && !isDeleteOpen && !isLeaveOpen;
  const errorMessage = toErrorMessage(rejection, unconfirmedChange);

  return (
    <Card role="form" aria-label="Edit task">
      <TaskEditorForm
        title={title}
        hasChanges={hasChanges}
        titleError={titleError}
        errorMessage={errorMessage}
        canEdit={canEdit}
        isSaving={isSaving}
        onChangeTitle={changeTitle}
        onSave={saveTask}
        status={status}
        onChangeStatus={changeStatus}
        priority={priority}
        onChangePriority={changePriority}
        steps={steps}
        groups={groups}
        stepsError={stepsError}
        onAddStep={addStep}
        onRenameStep={renameStep}
        onChangeStepEstimate={changeStepEstimate}
        onChangeStepLoopCount={changeStepLoopCount}
        onMoveStep={moveStep}
        onDeleteStep={deleteStep}
        onPasteSteps={pasteSteps}
        onMarkStepDone={markStepDone}
        onGroupSteps={groupSteps}
        onRenameGroup={renameGroup}
        onChangeGroupLoopCount={changeGroupLoopCount}
        onUngroup={ungroup}
        onDropStep={dropStep}
        onMoveGroup={moveGroup}
      />
      <TaskComments taskId={id} onDraftChange={setHasCommentDraft} />
      <Button
        title="Delete task"
        variant="destructive"
        disabled={!canEdit}
        onPress={requestDelete}
      />
      <Button
        title="Back to tasks"
        disabled={!canEdit}
        onPress={() => requestLeave(hasCommentDraft)}
      />
      <DeleteConfirmation
        title="Delete this task?"
        isOpen={isDeleteOpen}
        isDeleting={isDeleting}
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
      />
      <LeaveTaskConfirmation
        isOpen={isLeaveOpen}
        canSave={!hasCommentDraft}
        onSave={saveTask}
        onDiscard={discardChanges}
        onCancel={cancelLeave}
      />
    </Card>
  );
}

function toLoadErrorMessage(rejection: TaskEditorRejection | null): string {
  if (rejection === null) {
    return 'Your task could not be loaded.';
  }

  return rejectionMessages[rejection];
}

function toErrorMessage(
  rejection: TaskEditorRejection | null,
  unconfirmedChange: UnconfirmedTaskChange | null
): string | null {
  if (rejection !== null) {
    return rejectionMessages[rejection];
  }

  if (unconfirmedChange !== null) {
    return unconfirmedErrors[unconfirmedChange];
  }

  return null;
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
});
