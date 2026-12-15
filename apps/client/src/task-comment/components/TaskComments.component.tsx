import { toCommentDateText } from '@run-my-day/core/task-comment';
import type {
  TaskCommentRejection,
  UnconfirmedCommentChange,
} from '@run-my-day/core/task-comment-list';
import { type ComponentRef, useEffect, useRef } from 'react';
import { StyleSheet, type TextInput, View } from 'react-native';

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
  unauthorized: 'Your session expired, so this comment change was not saved.',
  forbidden: 'You do not have permission to change these comments.',
};

const loadRejectionMessages: Record<TaskCommentRejection, string> = {
  invalidText: 'The comments could not be loaded.',
  notFound: 'This task could not be found.',
  unauthorized: 'Your session expired, so the comments could not be loaded.',
  forbidden: 'You do not have permission to see these comments.',
};

const unconfirmedMessages: Record<UnconfirmedCommentChange, string> = {
  add: 'The server did not confirm the new comment. Open the task again to check.',
  edit: 'The server did not confirm your edit. Save again to make sure it is kept.',
  delete: 'The server did not confirm the deletion. Open the task again to check.',
};

export function TaskComments({ taskId, dayAndTimeHistory, today }: TaskCommentsProps) {
  const comments = useTaskComments(taskId);
  const { state } = comments;
  const { phase, editingCommentId } = state;
  const errorMessage = toErrorMessage(state.rejection, state.unconfirmedChange);
  const newCommentRef = useRef<ComponentRef<typeof TextInput>>(null);
  const wasAdding = useRef(false);

  useEffect(() => {
    if (wasAdding.current && phase === 'ready') {
      newCommentRef.current?.focus();
    }

    wasAdding.current = phase === 'adding';
  }, [phase]);

  if (phase === 'loading') {
    return <ThemedText aria-live="polite">Loading comments…</ThemedText>;
  }

  if (phase === 'loadFailed') {
    return (
      <View style={styles.section}>
        <FormErrorMessage message={toLoadErrorMessage(state.rejection)} />
        {state.rejection === null && <Button title="Try again" onPress={comments.retryLoad} />}
      </View>
    );
  }

  const isReady = phase === 'ready';
  const isDeleting = phase === 'deleting';

  return (
    <View role="group" aria-label="Comments" style={styles.section}>
      <ThemedText variant="label">Comments</ThemedText>
      <FormField
        ref={newCommentRef}
        label="New comment"
        isLabelShown={false}
        placeholder="Add a comment"
        value={state.newText}
        errorMessage={state.textError}
        editable={isReady}
        onChangeText={comments.changeNewText}
        onSubmitEditing={comments.addComment}
      />
      <SubmitButton
        title="Add comment"
        busyTitle="Adding…"
        variant="secondary"
        isBusy={phase === 'adding'}
        disabled={!isReady}
        onPress={comments.addComment}
      />
      {state.comments.length === 0 ? (
        <ThemedText variant="muted">No comments yet.</ThemedText>
      ) : (
        <View role="list" aria-label="Comments" style={styles.list}>
          {state.comments.map(comment =>
            comment.id === editingCommentId ? (
              <TaskCommentEditForm
                key={comment.id}
                text={state.editText}
                textError={state.editTextError}
                isSaving={phase === 'savingEdit'}
                onChangeText={comments.changeEditText}
                onSave={comments.saveEdit}
                onCancel={comments.cancelEdit}
              />
            ) : (
              <TaskCommentRow
                key={comment.id}
                comment={comment}
                dateText={toCommentDateText(dayAndTimeHistory, comment.createdAt, today)}
                canChange={isReady}
                onEdit={comments.startEdit}
                onDelete={comments.requestDelete}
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
        onConfirm={comments.confirmDelete}
        onCancel={comments.cancelDelete}
      />
    </View>
  );
}

function toLoadErrorMessage(rejection: TaskCommentRejection | null): string {
  return rejection === null
    ? 'The comments could not be loaded.'
    : loadRejectionMessages[rejection];
}

function toErrorMessage(
  rejection: TaskCommentRejection | null,
  unconfirmedChange: UnconfirmedCommentChange | null
): string | null {
  if (rejection !== null) {
    return rejectionMessages[rejection];
  }

  return unconfirmedChange === null ? null : unconfirmedMessages[unconfirmedChange];
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  list: { gap: spacing.sm },
});
