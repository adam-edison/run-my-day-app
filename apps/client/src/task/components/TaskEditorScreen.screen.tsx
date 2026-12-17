import { isTerminalStatus } from '@run-my-day/core/task';
import type {
  TaskEditorRejection,
  TaskEditorState,
  UnconfirmedTaskChange,
} from '@run-my-day/core/task-editor';
import { StyleSheet, View } from 'react-native';

import { SAVE_STATUS_TEXTS } from '../../form/autosave.messages';
import { Button } from '../../form/components/Button.component';
import { EditorConfirmations } from '../../form/components/EditorConfirmations.component';
import { EditorHeaderActions } from '../../form/components/EditorHeaderActions.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { Card } from '../../layout/components/Card.component';
import { TaskComments } from '../../task-comment/components/TaskComments.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import { useTaskEditor } from '../hooks/use-task-editor.hook';
import type { TaskEditorScreenProps } from '../task.domain';
import { CompletionToast } from './CompletionToast.component';
import { TaskEditorForm } from './TaskEditorForm.component';

const repeatedStepMessage =
  'The server rejected these steps because one appears twice. ' + 'Your changes are not saved.';

const rejectionMessages: Record<TaskEditorRejection, string> = {
  invalidTitle: 'The server rejected this title. Edit it to save again.',
  unauthorized: 'Your session expired, so this change is not saved yet. Sign in again to save it.',
  forbidden: 'You do not have permission to edit this task.',
  notFound: 'This task could not be found.',
  doneStepLocked: 'A done step cannot be changed. Undo its completion first.',
  endCountBelowCompletions:
    'This task was completed elsewhere, so the number of times is now too low. ' +
    'Choose a higher number to save.',
  taskLocked:
    'This task was made Done or Canceled elsewhere, so it cannot be edited. ' +
    'Your changes are not saved.',
  alreadyDone: 'This step is already done, so it was not marked done again.',
  repeatedStep: repeatedStepMessage,
  stepTooLong: 'A step can be at most 24 hours. Shorten the step to save again.',
  timeSpentTooLong: 'The server rejected this time spent. Enter a shorter time.',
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
    <EditorHeaderActions
      phase={phase}
      backLabel="Back"
      deleteLabel="Delete task"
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
        saveStatusText={SAVE_STATUS_TEXTS[saveStatus]}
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
        notes={state.notes}
        notesError={state.notesError}
        onChangeNotes={editor.changeNotes}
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
      <TaskComments
        taskId={id}
        dayAndTimeHistory={dayAndTimeHistory}
        today={today}
        isReadOnly={access.isReadOnly}
        canEdit={access.canEdit}
      />
      <EditorConfirmations
        deleteTitle="Delete this task?"
        phase={phase}
        saveStatus={saveStatus}
        onConfirmDelete={editor.confirmDelete}
        onCancelDelete={editor.cancelDelete}
        onLeave={editor.leaveWithoutChange}
        onCancelLeave={editor.cancelLeave}
      />
    </Card>
  );
}

function toEditAccess({ phase, saveStatus, status, isSavingProgress }: TaskEditorState) {
  const canChangeStatus = phase === 'ready';
  const isReadOnly = isTerminalStatus(status);
  const canEdit = canChangeStatus && !isReadOnly;
  const isSettled = saveStatus === 'saved' && !isSavingProgress;
  const canComplete = canChangeStatus && isSettled;
  const canMarkStepDone = canEdit && isSettled;
  return {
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
