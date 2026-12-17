import { toNoteBlocks } from '@run-my-day/core/task-notes';
import Pencil from 'lucide-react-native/icons/pencil';
import Trash2 from 'lucide-react-native/icons/trash-2';
import { useMemo } from 'react';
import { View } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { NoteBlocks } from '../../task/components/NoteBlocks.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, radius, spacing } from '../../theme/theme.domain';
import type { TaskCommentRowProps } from '../task-comment.domain';

export function TaskCommentRow({
  comment,
  dateText,
  canChange,
  onEdit,
  onDelete,
}: TaskCommentRowProps) {
  const styles = useStyles();
  const blocks = useMemo(() => toNoteBlocks(comment.text), [comment.text]);

  return (
    <View role="listitem" style={styles.row}>
      <View style={styles.header}>
        <ThemedText variant="muted" style={styles.date}>
          {dateText}
        </ThemedText>
        <IconButton
          label="Edit comment"
          icon={Pencil}
          disabled={!canChange}
          onPress={() => onEdit(comment.id)}
        />
        <IconButton
          label="Delete comment"
          icon={Trash2}
          disabled={!canChange}
          onPress={() => onDelete(comment.id)}
        />
      </View>
      <View style={styles.text}>
        <NoteBlocks blocks={blocks} />
      </View>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    gap: spacing.xs,
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
    paddingBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.popover,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  date: { flex: 1, fontSize: fontSize.caption },
  text: { paddingRight: spacing.sm },
}));
