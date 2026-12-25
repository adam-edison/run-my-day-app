import { routineTooLongMessage, toContainerTooLongMessage } from '@run-my-day/core/routine';
import { isLockedStatus } from '@run-my-day/core/task';
import type { TaskEditorState, UnconfirmedTaskChange } from '@run-my-day/core/task-editor';
import { View } from 'react-native';

import { EditorConfirmations } from '../../form/components/EditorConfirmations.component';
import { EditorHeaderActions } from '../../form/components/EditorHeaderActions.component';
import { PageMessage } from '../../layout/components/PageMessage.component';
import { useScreenSaveStatus } from '../../layout/hooks/use-screen-save-status.hook';
import { useScreenTitle } from '../../layout/hooks/use-screen-title.hook';
import { TaskComments } from '../../task-comment/components/TaskComments.component';
import { useTaskEditor } from '../hooks/use-task-editor.hook';
import type { TaskEditorScreenProps } from '../task.domain';
import { SHORTEN_TASK_MESSAGE, TASK_EDITOR_ERRORS } from '../task.messages';
import { CompletionToast } from './CompletionToast.component';
import { TaskEditorForm } from './TaskEditorForm.component';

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
        <PageMessage kind="loading" message="Loading your task…" />
      </>
    );
  }

  if (phase === 'loadFailed') {
    return (
      <>
        {header}
        <PageMessage
          kind="failed"
          message={toLoadErrorMessage(state)}
          onRetry={rejection === null ? editor.retryLoad : undefined}
        />
      </>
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
    <View role="form" aria-label="Edit task">
      {header}
      <TaskEditorForm
        taskId={id}
        title={state.title}
        titleError={state.titleError}
        errorMessage={errorMessage}
        canEdit={access.canEdit}
        canChangeStatus={access.canChangeStatus}
        isReadOnly={access.isReadOnly}
        onChangeTitle={editor.changeTitle}
        status={completion.status}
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
        details={editor.details}
        isCompleted={completion.completedDue !== null}
        repeat={state.repeat}
        dueError={state.dueDateError ?? state.dueTimeError}
        calendarSettings={editor.calendarSettings}
        onChangeDue={editor.changeDue}
        steps={state.steps}
        groups={state.groups}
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
        onConfirmArchive={editor.confirmArchive}
        onCancelArchive={editor.cancelArchive}
        onLeave={editor.leaveWithoutChange}
        onCancelLeave={editor.cancelLeave}
      />
    </View>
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
    return `${routineMessage} ${SHORTEN_TASK_MESSAGE}`;
  }

  return rejection === null ? null : TASK_EDITOR_ERRORS[rejection];
}
