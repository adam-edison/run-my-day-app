import ImagePlus from 'lucide-react-native/icons/image-plus';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { DeleteConfirmation } from '../../form/components/DeleteConfirmation.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { IconButton } from '../../form/components/IconButton.component';
import { WordButton } from '../../form/components/WordButton.component';
import { SectionHeader } from '../../layout/components/SectionHeader.component';
import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import type { TaskCommentsProps } from '../task-comment.domain';
import { COMMENT_DELETE_PROBLEMS, COMMENT_LOAD_ERRORS } from '../task-comment.messages';
import { TaskCommentRow } from './TaskCommentRow.component';

export function TaskComments({
  comments,
  image,
  dayAndTimeHistory,
  today,
  canEdit,
}: TaskCommentsProps) {
  const { phase, rows, rejection, deleteProblem, deleteDialog } = comments.state;

  if (phase === 'loading') {
    return (
      <View>
        <SectionHeader title="Comments" />
        <ThemedText aria-live="polite" variant="muted" style={styles.message}>
          Loading comments…
        </ThemedText>
      </View>
    );
  }

  if (phase === 'loadFailed') {
    return (
      <View>
        <SectionHeader title="Comments" />
        <View style={styles.message}>
          <FormErrorMessage message={COMMENT_LOAD_ERRORS[rejection ?? 'failed']} />
          {rejection === null && <Button title="Try again" onPress={comments.retryLoad} />}
        </View>
      </View>
    );
  }

  const errorMessage =
    deleteProblem === null ? image.errorMessage : COMMENT_DELETE_PROBLEMS[deleteProblem];

  return (
    <View role="group" aria-label="Comments">
      <SectionHeader title="Comments" detail={rows.length === 0 ? '' : String(rows.length)}>
        {canEdit && (
          <>
            <IconButton
              label="Add image to the comment"
              icon={ImagePlus}
              isInBar
              disabled={image.isUploading}
              onPressIn={image.holdPlace}
              onPress={image.chooseImage}
            />
            <WordButton text="Add comment" isStrong onPress={() => comments.startComment('')} />
          </>
        )}
      </SectionHeader>
      {errorMessage !== null && (
        <View style={styles.message}>
          <FormErrorMessage message={errorMessage} />
        </View>
      )}
      {rows.length === 0 ? (
        <ThemedText variant="muted" style={styles.message}>
          No comments yet.
        </ThemedText>
      ) : (
        <View role="list" aria-label="Comments">
          {rows.map(row => (
            <TaskCommentRow
              key={row.key}
              row={row}
              dayAndTimeHistory={dayAndTimeHistory}
              today={today}
              canEdit={canEdit}
              onChange={text => comments.changeText(row.key, text, 'typed')}
              onMoveCursor={cursor => image.moveCursor({ key: row.key, cursor })}
              onLeave={() => {
                image.moveCursor(null);
                comments.leaveComment(row.key);
              }}
              onDelete={comments.requestDelete}
            />
          ))}
        </View>
      )}
      <DeleteConfirmation
        title="Delete this comment?"
        isOpen={deleteDialog !== 'closed'}
        isDeleting={deleteDialog === 'deleting'}
        onConfirm={comments.confirmDelete}
        onCancel={comments.cancelDelete}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  message: { gap: 9, paddingHorizontal: cardPadding, paddingVertical: 9 },
});
