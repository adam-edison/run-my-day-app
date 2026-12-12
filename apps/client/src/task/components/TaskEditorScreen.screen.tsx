import type { TaskEditorRejection, UnconfirmedTaskChange } from '@run-my-day/core/task-editor';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { Card } from '../../layout/components/Card.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useTaskEditor } from '../hooks/use-task-editor.hook';
import { spacing } from '../../theme/theme.domain';
import type { TaskEditorScreenProps } from '../task.domain';
import { DeleteTaskConfirmation } from './DeleteTaskConfirmation.component';
import { LeaveTaskConfirmation } from './LeaveTaskConfirmation.component';
import { TaskEditorHeaderActions } from './TaskEditorHeaderActions.component';
import { TaskEditorForm } from './TaskEditorForm.component';

const rejectionMessages: Record<TaskEditorRejection, string> = {
  invalidTitle: 'The server rejected this title. Edit it and try again.',
  unauthorized: 'Your session has expired. Sign out and sign in again to edit this task.',
  forbidden: 'You do not have permission to edit this task.',
  notFound: 'This task could not be found.',
};

const unconfirmedErrors: Record<UnconfirmedTaskChange, string> = {
  save: 'The server did not confirm your changes. Save again to make sure they are kept.',
  delete: 'The server did not confirm the deletion. See whether your task list still has it.',
};

export function TaskEditorScreen({ id, onDone }: TaskEditorScreenProps) {
  const {
    state,
    hasChanges,
    retryLoad,
    changeTitle,
    changeDue,
    stepActions,
    saveTask,
    requestLeave,
    cancelLeave,
    discardChanges,
    requestDelete,
    cancelDelete,
    confirmDelete,
  } = useTaskEditor(id, onDone);
  const { phase, stepMode, selectedKeys, title, steps, due, titleError, stepsError } = state;
  const { dueDateError, dueTimeError, rejection, unconfirmedChange } = state;
  const header = (
    <TaskEditorHeaderActions
      phase={phase}
      onLeave={requestLeave}
      onClose={onDone}
      onDelete={requestDelete}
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
        {rejection === null && <Button title="Try again" onPress={retryLoad} />}
      </View>
    );
  }

  if (phase === 'done') {
    return null;
  }

  const isSaving = phase === 'saving';
  const isDeleting = phase === 'deleting';
  const isDeleteOpen = phase === 'confirmingDelete' || isDeleting;
  const isLeaveOpen = phase === 'confirmingLeave';
  const canEdit = !isSaving && !isDeleteOpen && !isLeaveOpen;
  const errorMessage = toErrorMessage(rejection, unconfirmedChange);

  return (
    <Card role="form" aria-label="Edit task">
      {header}
      <TaskEditorForm
        title={title}
        hasChanges={hasChanges}
        titleError={titleError}
        errorMessage={errorMessage}
        canEdit={canEdit}
        isSaving={isSaving}
        onChangeTitle={changeTitle}
        onSave={saveTask}
        due={due}
        dueDateError={dueDateError}
        dueTimeError={dueTimeError}
        onChangeDue={changeDue}
        steps={steps}
        stepsError={stepsError}
        stepMode={stepMode}
        selectedKeys={selectedKeys}
        stepActions={stepActions}
      />
      <DeleteTaskConfirmation
        isOpen={isDeleteOpen}
        isDeleting={isDeleting}
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
      />
      <LeaveTaskConfirmation
        isOpen={isLeaveOpen}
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
