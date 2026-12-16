import { View } from 'react-native';

import { SAVE_STATUS_TEXTS } from '../../form/autosave.messages';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import { toSaveNoteText } from '../routine-run.messages';
import type { RunSaveNotesProps } from '../routine-run.domain';

export function RunSaveNotes({ notes, isRetryingSave }: RunSaveNotesProps) {
  const styles = useStyles();

  if (notes.length === 0 && !isRetryingSave) {
    return null;
  }

  return (
    <View role="alert" style={styles.notes}>
      {isRetryingSave && <ThemedText variant="error">{SAVE_STATUS_TEXTS.retrying}</ThemedText>}
      {notes.map((note, index) => (
        <ThemedText key={`${note.stepTitle}-${index}`} variant="error">
          {toSaveNoteText(note)}
        </ThemedText>
      ))}
    </View>
  );
}

const useStyles = themedStyles(() => ({
  notes: { gap: spacing.xs },
}));
