import { isTerminalStatus } from '@run-my-day/core/task';
import type {
  SaveStatus,
  TaskEditorRejection,
  TaskEditorState,
  UnconfirmedTaskChange,
} from '@run-my-day/core/task-editor';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { Card } from '../../layout/components/Card.component';
import { DeleteConfirmation } from '../../layout/components/DeleteConfirmation.component';
import { TaskComments } from '../../task-comment/components/TaskComments.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import { useTaskEditor } from '../hooks/use-task-editor.hook';
import type { TaskEditorScreenProps } from '../task.domain';
import { CompletionToast } from './CompletionToast.component';
import { LeaveTaskConfirmation } from './LeaveTaskConfirmation.component';
import { TaskEditorForm } from './TaskEditorForm.component';
import { TaskEditorHeaderActions } from './TaskEditorHeaderActions.component';

const repeatedStepMessage =
  'The server rejected these steps because one appears twice. ' + 'Your changes are not saved.';

const rejectionMessages: Record<TaskEditorRejection, string> = {
  invalidTitle: 'The server rejected this title. Edit it to save again.',
  unauthorized: 'Your session expired, so this change was not saved. Edit again to save it.',
  forbidden: 'You do not have permission to edit this task.',
  notFound: 'This task could not be found.',
  doneStepLocked: 'A done step cannot be changed. Undo its completion first.',
  taskLocked:
    'This task was made Done or Canceled elsewhere, so it cannot be edited. ' +
    'Your changes are not saved.',
  repeatedStep: repeatedStepMessage,
  stepTooLong: 'A step can be at most 24 hours. Shorten the step to save again.',
  timeSpentTooLong: 'The server rejected this time spent. Enter a shorter time.',
};

const saveStatusTexts: Record<SaveStatus, string> = {
  saved: 'All changes saved',
  saving: 'Saving…',
  invalid: 'Not saved. Fix the errors below to save.',
  retrying: 'Not saved yet. The app keeps trying to reach the server.',
  refused: 'Not saved.',
};

const unsavedReasons: Record<SaveStatus, string> = {
  saved: '',
  saving: '',
  invalid: 'A field has an error, so your changes are not saved.',
  retrying: 'The app could not reach the server, so your changes are not saved.',
  refused: 'The server refused your changes, so they are not saved.',
};

const unconfirmedMessages: Record<UnconfirmedTaskChange, string> = {
  stepDone: 'The server did not confirm that the step is done. Open the task again to check.',
  complete: 'The server did not confirm that the task is done. Open the task again to check.',
  restore: 'The server did not confirm the undo. Open the task again to check.',
  delete: 'The server did not confirm the deletion. See whether your task list still has it.',
};

export function TaskEditorScreen({ id, onDone }: TaskEditorScreenProps) {
  const editor = useTaskEditor(id, onDone);
  const { state, stepActions } = editor;
  const { phase, saveStatus, rejection, unconfirmedChange } = state;
  const header = (
    <TaskEditorHeaderActions
      phase={phase}
      onLeave={editor.requestLeave}
      onClose={onDone}
      onDelete={editor.requestDelete}
    />
  );

  if (phase === 'loading') {
    return (
      <>
        {header}
        <ThemedText aria-live="polite">Loading your task…</ThemedText>
      </>
    );
  }

  if (phase === 'loadFailed') {
    return (
      <View style={styles.form}>
        {header}
        <FormErrorMessage message={toLoadErrorMessage(rejection)} />
        {rejection === null && <Button title="Try again" onPress={editor.retryLoad} />}
      </View>
    );
  }

  if (phase === 'done') {
    return null;
  }

  const access = toEditAccess(state);
  const { isDeleting, isDeleteOpen, isLeaveOpen } = access;
  const errorMessage = toErrorMessage(rejection, unconfirmedChange);
  const undoControls = {
    canUndo: state.canUndo,
    canRedo: state.canRedo,
    onUndo: editor.undo,
    onRedo: editor.redo,
  };
  const { completion, dayAndTimeHistory } = editor;
  const { today } = editor.calendarSettings;
  const toast = (
    <CompletionToast
      nextDueText={completion.nextDueText}
      canUndo={state.canUndo}
      onUndo={editor.undo}
      onClose={editor.closeCompletion}
    />
  );

  return (
    <Card role="form" aria-label="Edit task">
      {header}
      <TaskEditorForm
        title={state.title}
        titleError={state.titleError}
        saveStatusText={saveStatusTexts[saveStatus]}
        errorMessage={errorMessage}
        canEdit={access.canEdit}
        canChangeStatus={access.canChangeStatus}
        isReadOnly={access.isReadOnly}
        onChangeTitle={editor.changeTitle}
        status={completion.status}
        isRepeating={state.repeat !== null}
        onChangeStatus={editor.changeStatus}
        canComplete={access.canComplete}
        isSlidingIn={completion.isSlidingIn}
        onCompleteTask={editor.completeTask}
        priority={state.priority}
        onChangePriority={editor.changePriority}
        due={state.due}
        completedDue={completion.completedDue}
        repeat={state.repeat}
        dueError={state.dueDateError ?? state.dueTimeError}
        calendarSettings={editor.calendarSettings}
        onChangeDue={editor.changeDue}
        steps={state.steps}
        stepsError={state.stepsError}
        stepMode={state.stepMode}
        canMarkStepDone={access.canMarkStepDone}
        selectedKeys={state.selectedKeys}
        stepActions={stepActions}
        undoControls={undoControls}
        toast={toast}
      />
      <TaskComments taskId={id} dayAndTimeHistory={dayAndTimeHistory} today={today} />
      <DeleteConfirmation
        title="Delete this task?"
        isOpen={isDeleteOpen}
        isDeleting={isDeleting}
        onConfirm={editor.confirmDelete}
        onCancel={editor.cancelDelete}
      />
      <LeaveTaskConfirmation
        isOpen={isLeaveOpen}
        reason={unsavedReasons[saveStatus]}
        onLeave={editor.leaveWithoutChange}
        onCancel={editor.cancelLeave}
      />
    </Card>
  );
}

function toEditAccess({ phase, saveStatus, status, isSavingProgress }: TaskEditorState) {
  const isDeleting = phase === 'deleting';
  const isDeleteOpen = phase === 'confirmingDelete' || isDeleting;
  const isLeaveOpen = phase === 'confirmingLeave';
  const canChangeStatus = !isDeleteOpen && !isLeaveOpen;
  const isReadOnly = isTerminalStatus(status);
  const canEdit = canChangeStatus && !isReadOnly;
  const isSettled = saveStatus === 'saved' && !isSavingProgress;
  const canComplete = canChangeStatus && isSettled;
  const canMarkStepDone = canEdit && isSettled;
  return {
    isDeleting,
    isDeleteOpen,
    isLeaveOpen,
    canChangeStatus,
    isReadOnly,
    canEdit,
    canComplete,
    canMarkStepDone,
  };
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

  return unconfirmedChange === null ? null : unconfirmedMessages[unconfirmedChange];
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
});
