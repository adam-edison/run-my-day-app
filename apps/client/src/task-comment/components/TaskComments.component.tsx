import type {
  TaskCommentListState,
  TaskCommentRejection,
} from '@run-my-day/core/task-comment-list';
import { StyleSheet, View } from 'react-native';

import { AddForm } from '../../form/components/AddForm.component';
import { Button } from '../../form/components/Button.component';
import { DeleteConfirmation } from '../../form/components/DeleteConfirmation.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { ReadOnlyFields } from '../../form/components/ReadOnlyFields.component';
import type { UnconfirmedSave } from '../../form/form.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import { useTaskComments } from '../hooks/use-task-comments.hook';
import {
  ADD_COMMENT_TEXTS,
  COMMENT_LOAD_ERRORS,
  COMMENT_SAVE_ERRORS,
  UNCONFIRMED_COMMENT_CHANGES,
  UNCONFIRMED_COMMENT_MESSAGE,
} from '../task-comment.messages';
import type { TaskCommentsProps } from '../task-comment.domain';
import { TaskCommentList } from './TaskCommentList.component';

export function TaskComments({
  taskId,
  dayAndTimeHistory,
  today,
  isReadOnly,
  canEdit,
}: TaskCommentsProps) {
  const comments = useTaskComments(taskId);
  const { state } = comments;
  const { phase } = state;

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

  const isEditing = phase === 'editing' || phase === 'savingEdit';
  const isDeleting = phase === 'deleting';
  const saveError = toSaveError(state);

  return (
    <View role="group" aria-label="Comments" style={styles.section}>
      <ThemedText variant="label">Comments</ThemedText>
      <ReadOnlyFields isReadOnly={isReadOnly}>
        <AddForm
          texts={ADD_COMMENT_TEXTS}
          value={state.newText}
          fieldError={state.textError}
          saveError={isEditing ? null : saveError}
          canAdd={canEdit && (phase === 'ready' || phase === 'adding')}
          isSaving={phase === 'adding'}
          unconfirmedSave={toUnconfirmedAdd(state, comments.addComment)}
          onChangeValue={comments.changeNewText}
          onSubmit={comments.addComment}
        />
        <TaskCommentList
          state={state}
          actions={comments}
          saveError={saveError}
          dayAndTimeHistory={dayAndTimeHistory}
          today={today}
          canEdit={canEdit}
        />
      </ReadOnlyFields>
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
  return rejection === null ? COMMENT_LOAD_ERRORS.failed : COMMENT_LOAD_ERRORS[rejection];
}

function toSaveError({ rejection, unconfirmedChange }: TaskCommentListState): string | null {
  if (rejection !== null) {
    return COMMENT_SAVE_ERRORS[rejection];
  }

  const isOtherChange = unconfirmedChange !== null && unconfirmedChange !== 'add';
  return isOtherChange ? UNCONFIRMED_COMMENT_CHANGES[unconfirmedChange] : null;
}

function toUnconfirmedAdd(
  { unconfirmedChange }: TaskCommentListState,
  onAction: () => void
): UnconfirmedSave | null {
  return unconfirmedChange === 'add'
    ? { message: UNCONFIRMED_COMMENT_MESSAGE, actionTitle: 'Try again', onAction }
    : null;
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
});
