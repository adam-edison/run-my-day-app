import { toCommentDateText } from '@run-my-day/core/task-comment';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { TaskCommentListProps } from '../task-comment.domain';
import { TaskCommentEditForm } from './TaskCommentEditForm.component';
import { TaskCommentRow } from './TaskCommentRow.component';

export function TaskCommentList({
  state,
  actions,
  saveError,
  dayAndTimeHistory,
  today,
  canEdit,
}: TaskCommentListProps) {
  const { phase, editingCommentId } = state;
  const canChangeRows = canEdit && phase === 'ready';

  if (state.comments.length === 0) {
    return <ThemedText variant="muted">No comments yet.</ThemedText>;
  }

  return (
    <View role="list" aria-label="Comments" style={styles.list}>
      {state.comments.map(comment =>
        comment.id === editingCommentId ? (
          <TaskCommentEditForm
            key={comment.id}
            text={state.editText}
            textError={state.editTextError ?? saveError}
            isSaving={phase === 'savingEdit'}
            canChange={canEdit}
            onChangeText={actions.changeEditText}
            onSave={actions.saveEdit}
            onCancel={actions.cancelEdit}
          />
        ) : (
          <TaskCommentRow
            key={comment.id}
            comment={comment}
            dateText={toCommentDateText(dayAndTimeHistory, comment.createdAt, today)}
            canChange={canChangeRows}
            onEdit={actions.startEdit}
            onDelete={actions.requestDelete}
          />
        )
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
});
