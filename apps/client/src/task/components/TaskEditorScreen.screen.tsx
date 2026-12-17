import { isTerminalStatus } from '@run-my-day/core/task';
import type {
  TaskEditorRejection,
  TaskEditorState,
  UnconfirmedTaskChange,
} from '@run-my-day/core/task-editor';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { EditorConfirmations } from '../../form/components/EditorConfirmations.component';
import { EditorHeaderActions } from '../../form/components/EditorHeaderActions.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { useSaveStatusText } from '../../form/hooks/use-save-status-text.hook';
import { Card } from '../../layout/components/Card.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import { useTaskEditor } from '../hooks/use-task-editor.hook';
import type { TaskEditorScreenProps } from '../task.domain';
import { TASK_EDITOR_ERRORS } from '../task.messages';
import { CompletionToast } from './CompletionToast.component';

import { TaskEditorForm } from './TaskEditorForm.component';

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
  const saveStatusText = useSaveStatusText(saveStatus);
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
  const { completion } = editor;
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
        saveStatusText={saveStatusText}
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
      <EditorConfirmations
        deleteTitle="Delete this task?"
        phase={phase}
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

  return TASK_EDITOR_ERRORS[rejection];
}

function toErrorMessage(
  rejection: TaskEditorRejection | null,
  unconfirmedChange: UnconfirmedTaskChange | null
): string | null {
  if (rejection !== null) {
    return TASK_EDITOR_ERRORS[rejection];
  }

  return unconfirmedChange === null ? null : unconfirmedMessages[unconfirmedChange];
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
});
