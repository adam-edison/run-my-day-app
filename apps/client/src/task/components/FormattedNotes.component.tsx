import { toNoteBlocks } from '@run-my-day/core/task-notes';
import Pencil from 'lucide-react-native/icons/pencil';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import type { FormattedNotesProps } from '../notes.domain';
import { NoteBlocks } from './NoteBlocks.component';

export function FormattedNotes({ notes, canEdit, onEdit }: FormattedNotesProps) {
  const styles = useStyles();
  const blocks = useMemo(() => toNoteBlocks(notes), [notes]);

  return (
    <View style={styles.field}>
      <View style={styles.header}>
        <ThemedText variant="label">Notes</ThemedText>
        {canEdit && (
          <View style={styles.editButton}>
            <IconButton label="Edit notes" icon={Pencil} onPress={onEdit} />
          </View>
        )}
      </View>
      <Pressable
        role="region"
        aria-label="Notes"
        tabIndex={-1}
        disabled={!canEdit}
        style={styles.notes}
        onPress={onEdit}
      >
        <NoteBlocks blocks={blocks} />
      </Pressable>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  field: { gap: spacing.sm },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  editButton: { marginVertical: -spacing.sm },
  notes: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.card,
  },
}));
