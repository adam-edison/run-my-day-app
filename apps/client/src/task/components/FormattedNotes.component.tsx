import { toNoteBlocks } from '@run-my-day/core/task-notes';
import { useMemo } from 'react';
import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import type { FormattedNotesProps } from '../task.domain';
import { NoteBlocks } from './NoteBlocks.component';

export function FormattedNotes({ notes }: FormattedNotesProps) {
  const styles = useStyles();
  const blocks = useMemo(() => toNoteBlocks(notes), [notes]);

  return (
    <View style={styles.field}>
      <ThemedText variant="label">Formatted notes</ThemedText>
      <View role="region" aria-label="Formatted notes" style={styles.notes}>
        <NoteBlocks blocks={blocks} />
      </View>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  field: { gap: spacing.sm },
  notes: {
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
  },
}));
