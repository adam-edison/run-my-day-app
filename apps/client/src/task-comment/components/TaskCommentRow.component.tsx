import { toCommentDateText } from '@run-my-day/core/task-comment';
import Pencil from 'lucide-react-native/icons/pencil';
import Trash2 from 'lucide-react-native/icons/trash-2';
import { View } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import type { TaskCommentRowProps } from '../task-comment.domain';

export function TaskCommentRow({ comment, canEdit, onEdit, onDelete }: TaskCommentRowProps) {
  const styles = useStyles();
  const date = toCommentDateText(comment.createdAt);

  return (
    <View role="listitem" style={styles.row}>
      <View style={styles.header}>
        <ThemedText variant="muted" style={styles.date}>
          {date}
        </ThemedText>
        <IconButton
          label={`Edit comment “${comment.text}”`}
          icon={Pencil}
          disabled={!canEdit}
          onPress={() => onEdit(comment.id)}
        />
        <IconButton
          label={`Delete comment “${comment.text}”`}
          icon={Trash2}
          disabled={!canEdit}
          onPress={() => onDelete(comment.id)}
        />
      </View>
      <ThemedText>{comment.text}</ThemedText>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.popover,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  date: { flex: 1 },
}));
