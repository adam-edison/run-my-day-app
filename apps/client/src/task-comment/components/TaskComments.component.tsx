import type { TaskCommentRejection } from '@run-my-day/core/task-comment';
import type { UnconfirmedCommentChange } from '@run-my-day/core/task-comment-list';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { FormField } from '../../form/components/FormField.component';
import { SubmitButton } from '../../form/components/SubmitButton.component';
import { DeleteConfirmation } from '../../layout/components/DeleteConfirmation.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import { useTaskComments } from '../hooks/use-task-comments.hook';
import type { TaskCommentsProps } from '../task-comment.domain';
import { TaskCommentEditForm } from './TaskCommentEditForm.component';
import { TaskCommentRow } from './TaskCommentRow.component';

const rejectionMessages: Record<TaskCommentRejection, string> = {
  invalidText: 'The server rejected this comment. Edit it and try again.',
  notFound: 'This comment or its task could not be found.',
  unauthorized: 'Your session has expired. Sign out and sign in again to change comments.',
  forbidden: 'You do not have permission to change these comments.',
};

const unconfirmedErrors: Record<UnconfirmedCommentChange, string> = {
  add:
    'The server did not confirm the new comment. ' +
    'Open the task again to see whether it was added.',
  edit: 'The server did not confirm your edit. Save again to make sure it is kept.',
  delete: 'The server did not confirm the deletion. Open the task again to see whether it is gone.',
};

export function TaskComments({ taskId, onDraftChange }: TaskCommentsProps) {
  const {
    state,
    hasDraft,
    retryLoad,
    changeNewText,
    addComment,
    startEdit,
    changeEditText,
    saveEdit,
    cancelEdit,
    requestDelete,
    cancelDelete,
    confirmDelete,
  } = useTaskComments(taskId);
  const { phase, comments, newText, editText, textError, editTextError, editingCommentId } = state;
  const errorMessage = toErrorMessage(state.rejection, state.unconfirmedChange);

  useEffect(() => {
    onDraftChange(hasDraft);
  }, [hasDraft, onDraftChange]);

  if (phase === 'loading') {
    return <ThemedText aria-live="polite">Loading comments…</ThemedText>;
  }

  if (phase === 'loadFailed') {
    return (
      <View style={styles.section}>
        <FormErrorMessage message={errorMessage ?? 'The comments could not be loaded.'} />
        {state.rejection === null && <Button title="Try again" onPress={retryLoad} />}
      </View>
    );
  }

  const isReady = phase === 'ready';
  const isDeleting = phase === 'deleting';

  return (
    <View style={styles.section}>
      <ThemedText variant="label">Comments</ThemedText>
      <FormField
        label="New comment"
        isLabelShown={false}
        placeholder="Add a comment"
        value={newText}
        errorMessage={textError}
        editable={isReady}
        onChangeText={changeNewText}
        onSubmitEditing={addComment}
      />
      <SubmitButton
        title="Add comment"
        busyTitle="Adding…"
        variant="secondary"
        isBusy={phase === 'adding'}
        disabled={!isReady}
        onPress={addComment}
      />
      {comments.length === 0 ? (
        <ThemedText variant="muted">No comments yet.</ThemedText>
      ) : (
        <View role="list" aria-label="Comments" style={styles.list}>
          {comments.map(comment =>
            comment.id === editingCommentId ? (
              <TaskCommentEditForm
                key={comment.id}
                text={editText}
                textError={editTextError}
                isSaving={phase === 'savingEdit'}
                onChangeText={changeEditText}
                onSave={saveEdit}
                onCancel={cancelEdit}
              />
            ) : (
              <TaskCommentRow
                key={comment.id}
                comment={comment}
                canEdit={isReady}
                onEdit={startEdit}
                onDelete={requestDelete}
              />
            )
          )}
        </View>
      )}
      <FormErrorMessage message={errorMessage} />
      <DeleteConfirmation
        title="Delete this comment?"
        isOpen={phase === 'confirmingDelete' || isDeleting}
        isDeleting={isDeleting}
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
      />
    </View>
  );
}

function toErrorMessage(
  rejection: TaskCommentRejection | null,
  unconfirmedChange: UnconfirmedCommentChange | null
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
  section: { gap: spacing.md },
  list: { gap: spacing.sm },
});
