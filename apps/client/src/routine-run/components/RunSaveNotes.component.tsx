import { View } from 'react-native';

import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import { toSaveNoteText } from '../routine-run.messages';
import type { RunSaveNotesProps } from '../routine-run.domain';

export function RunSaveNotes({ notes }: RunSaveNotesProps) {
  const styles = useStyles();

  if (notes.length === 0) {
    return null;
  }

  return (
    <View role="alert" style={styles.notes}>
      {notes.map((note, index) => (
        <ThemedText key={`${note.stepTitle}-${index}`} variant="error">
          {toSaveNoteText(note)}
        </ThemedText>
      ))}
    </View>
  );
}

const useStyles = themedStyles(() => ({
  notes: { gap: spacing.xs, padding: cardPadding },
}));
