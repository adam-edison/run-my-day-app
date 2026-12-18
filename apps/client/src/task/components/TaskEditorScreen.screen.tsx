import { routineTooLongMessage, toContainerTooLongMessage } from '@run-my-day/core/routine';
import { isLockedStatus } from '@run-my-day/core/task';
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
import { useScreenSaveStatus } from '../../layout/hooks/use-screen-save-status.hook';
import { useScreenTitle } from '../../layout/hooks/use-screen-title.hook';
import { TaskComments } from '../../task-comment/components/TaskComments.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import { useTaskEditor } from '../hooks/use-task-editor.hook';
import type { TaskEditorScreenProps } from '../task.domain';
import { CompletionToast } from './CompletionToast.component';
import { TaskEditorForm } from './TaskEditorForm.component';

const repeatedStepMessage =
  'The server rejected these steps because one appears twice. ' + 'Your changes are not saved.';

const shortenTaskMessage = 'Shorten the task to save again.';

const rejectionMessages: Record<Exclude<TaskEditorRejection, 'routineTooLong'>, string> = {
  invalidTitle: 'The server rejected this title. Edit it to save again.',
  unauthorized: 'Your session expired, so this change is not saved yet. Sign in again to save it.',
  forbidden: 'You do not have permission to edit this task.',
  notFound: 'This task could not be found.',
  doneStepLocked: 'A done step cannot be changed. Undo its completion first.',
  endCountBelowCompletions:
    'This task was completed elsewhere, so the number of times is now too low. ' +
    'Choose a higher number to save.',
  taskLocked:
    'This task was made Done, Canceled, or Archived elsewhere, so it cannot be edited. ' +
    'Your changes are not saved.',
  alreadyDone: 'This step is already done, so it was not marked done again.',
  repeatedStep: repeatedStepMessage,
  stepTooLong: 'A step can be at most 24 hours. Shorten the step to save again.',
  timeSpentTooLong: 'The server rejected this time spent. Enter a shorter time.',
  taskTooLong: `A task can be at most 24 hours. ${shortenTaskMessage}`,
};

const unconfirmedMessages: Record<UnconfirmedTaskChange, string> = {
  stepDone: 'The server did not confirm that the step is done. Open the task again to check.',
  complete: 'The server did not confirm that the task is done. Open the task again to check.',
  restore: 'The server did not confirm the undo. Open the task again to check.',
};

export function TaskEditorScreen({ id, onDone }: TaskEditorScreenProps) {
  const editor = useTaskEditor(id, onDone);
  const { state, stepActions } = editor;
  const { phase, saveStatus, rejection } = state;
  useScreenTitle(state.title);
  useScreenSaveStatus(saveStatus);
  const header = (
    <EditorHeaderActions
      phase={phase}
      backLabel="Back"
      archiveLabel="Archive task"
      isArchived={false}
      canArchive={state.status !== 'archived'}
      onLeave={editor.requestLeave}
      onClose={onDone}
      onArchive={editor.requestArchive}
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
        <FormErrorMessage message={toLoadErrorMessage(state)} />
        {rejection === null && <Button title="Try again" onPress={editor.retryLoad} />}
      </View>
    );
  }

  if (phase === 'done') {
    return null;
  }

  const access = toEditAccess(state);
  const errorMessage = toErrorMessage(state);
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
        taskId={id}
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
        archiveTitle="Archive this task?"
        phase={phase}
        saveStatus={saveStatus}
        onConfirmArchive={editor.confirmArchive}
        onCancelArchive={editor.cancelArchive}
        onLeave={editor.leaveWithoutChange}
        onCancelLeave={editor.cancelLeave}
      />
    </Card>
  );
}

function toEditAccess({ phase, saveStatus, status, isSavingProgress }: TaskEditorState) {
  const canChangeStatus = phase === 'ready';
  const isReadOnly = isLockedStatus(status);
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

function toLoadErrorMessage(state: TaskEditorState): string {
  return toRejectionMessage(state) ?? 'Your task could not be loaded.';
}

function toErrorMessage(state: TaskEditorState): string | null {
  const { unconfirmedChange } = state;
  const unconfirmedMessage =
    unconfirmedChange === null ? null : unconfirmedMessages[unconfirmedChange];
  return toRejectionMessage(state) ?? unconfirmedMessage;
}

function toRejectionMessage({ rejection, tooLongRoutineNames }: TaskEditorState): string | null {
  if (rejection === 'routineTooLong') {
    const routineMessage =
      tooLongRoutineNames.length === 0
        ? routineTooLongMessage
        : toContainerTooLongMessage(tooLongRoutineNames);
    return `${routineMessage} ${shortenTaskMessage}`;
  }

  return rejection === null ? null : rejectionMessages[rejection];
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
});
