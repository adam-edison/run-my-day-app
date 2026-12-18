import { toNoteBlocks } from '@run-my-day/core/task-notes';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import { useNotesCaret } from '../hooks/use-notes-caret.hook';
import { NotesSourceContext } from '../notes-source.context';
import type { FormattedNotesProps } from '../notes.domain';
import { NoteBlocks } from './NoteBlocks.component';

export function FormattedNotes({ notes, canEdit, onEdit }: FormattedNotesProps) {
  const styles = useStyles();
  const blocks = useMemo(() => toNoteBlocks(notes), [notes]);
  const { sources, findCaret } = useNotesCaret(notes);

  return (
    <View style={styles.field}>
      <ThemedText variant="label">Notes</ThemedText>
      <Pressable
        role="region"
        aria-label="Notes"
        tabIndex={canEdit ? 0 : -1}
        disabled={!canEdit}
        style={styles.notes}
        onPress={event => {
          const caret = findCaret(event);
          onEdit(caret);
        }}
      >
        <NotesSourceContext value={sources}>
          <NoteBlocks blocks={blocks} />
        </NotesSourceContext>
      </Pressable>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  field: { gap: spacing.sm },
  notes: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.card,
  },
}));
