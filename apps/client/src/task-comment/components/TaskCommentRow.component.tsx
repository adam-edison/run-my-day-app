import { toCommentDateText } from '@run-my-day/core/task-comment';
import Trash2 from 'lucide-react-native/icons/trash-2';
import { View } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { MarkdownField } from '../../task/components/MarkdownField.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { TaskCommentRowProps } from '../task-comment.domain';

export function TaskCommentRow({
  row,
  headers,
  dayAndTimeHistory,
  today,
  canEdit,
  onChange,
  onMoveCursor,
  onLeave,
  onDelete,
}: TaskCommentRowProps) {
  const styles = useStyles();
  const { commentId, createdAt, text } = row;
  const dateText =
    createdAt === null ? 'New comment' : toCommentDateText(dayAndTimeHistory, createdAt, today);

  return (
    <View role="listitem" style={styles.row}>
      <View style={styles.header}>
        <ThemedText variant="muted" style={styles.date}>
          {dateText}
        </ThemedText>
        {canEdit && commentId !== null && (
          <IconButton label="Delete comment" icon={Trash2} onPress={() => onDelete(commentId)} />
        )}
      </View>
      <MarkdownField
        label={commentId === null ? 'New comment' : `Comment of ${dateText}`}
        placeholder="Write a comment in Markdown"
        emptyText=""
        text={text}
        errorMessage={null}
        canEdit={canEdit}
        headers={headers}
        isOpenAtStart={text === ''}
        onChange={onChange}
        onMoveCursor={onMoveCursor}
        onLeave={onLeave}
      />
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: { borderBottomWidth: 1, borderColor: colors.border },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 32,
    marginBottom: -9,
    paddingLeft: 15,
    paddingRight: 8,
  },
  date: { flex: 1, fontSize: 14, lineHeight: 19 },
}));
