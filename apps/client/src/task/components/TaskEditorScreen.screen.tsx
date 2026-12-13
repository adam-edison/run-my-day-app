import type {
  SaveStatus,
  TaskEditorRejection,
  UnconfirmedTaskChange,
} from '@run-my-day/core/task-editor';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { Card } from '../../layout/components/Card.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import { useTaskEditor } from '../hooks/use-task-editor.hook';
import type { TaskEditorScreenProps } from '../task.domain';
import { DeleteTaskConfirmation } from './DeleteTaskConfirmation.component';
import { LeaveTaskConfirmation } from './LeaveTaskConfirmation.component';
import { TaskEditorForm } from './TaskEditorForm.component';
import { TaskEditorHeaderActions } from './TaskEditorHeaderActions.component';

const rejectionMessages: Record<TaskEditorRejection, string> = {
  invalidTitle: 'The server rejected this title. Edit it to save again.',
  unauthorized: 'Your session has expired. Sign out and sign in again to edit this task.',
  forbidden: 'You do not have permission to edit this task.',
  notFound: 'This task could not be found.',
  doneStepLocked: 'A done step cannot be changed. Undo its completion first.',
  settingsMissing: 'Save your day and time settings in Settings, then complete the task again.',
  noLaterOccurrence: 'This repeat has no later date to skip to.',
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
  skip: 'The server did not confirm the skipped date. Open the task again to check.',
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

  const isDeleting = phase === 'deleting';
  const isDeleteOpen = phase === 'confirmingDelete' || isDeleting;
  const isLeaveOpen = phase === 'confirmingLeave';
  const canEdit = !isDeleteOpen && !isLeaveOpen;
  const canMarkStepDone = canEdit && saveStatus === 'saved' && !state.isSavingProgress;
  const errorMessage = toErrorMessage(rejection, unconfirmedChange);
  const undoControls = {
    canUndo: state.canUndo,
    canRedo: state.canRedo,
    onUndo: editor.undo,
    onRedo: editor.redo,
  };

  return (
    <Card role="form" aria-label="Edit task">
      {header}
      <TaskEditorForm
        title={state.title}
        titleError={state.titleError}
        saveStatusText={saveStatusTexts[saveStatus]}
        errorMessage={errorMessage}
        canEdit={canEdit}
        onChangeTitle={editor.changeTitle}
        status={state.status}
        onChangeStatus={editor.changeStatus}
        canComplete={canMarkStepDone}
        onCompleteTask={editor.completeTask}
        due={state.due}
        dueDateError={state.dueDateError}
        dueTimeError={state.dueTimeError}
        onChangeDue={editor.changeDue}
        repeat={state.repeat}
        repeatError={state.repeatError}
        onChangeRepeat={editor.changeRepeat}
        onSkipOccurrence={editor.skipOccurrence}
        steps={state.steps}
        stepsError={state.stepsError}
        stepMode={state.stepMode}
        canMarkStepDone={canMarkStepDone}
        selectedKeys={state.selectedKeys}
        stepActions={stepActions}
        undoControls={undoControls}
      />
      <DeleteTaskConfirmation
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
