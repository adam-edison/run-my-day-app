import { insertImageMarkdown } from '@run-my-day/core/task-image';
import { useRef, useState } from 'react';
import { StyleSheet, type TextInputInstance, View } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { FormField } from '../../form/components/FormField.component';
import { ReadOnlyFields } from '../../form/components/ReadOnlyFields.component';
import { useCaretScroll } from '../../form/hooks/use-caret-scroll.hook';
import { AddImageButton } from '../../task-image/components/AddImageButton.component';
import { useImageUpload } from '../../task-image/hooks/use-image-upload.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { TaskNotesProps } from '../notes.domain';
import { FormattedNotes } from './FormattedNotes.component';

export function TaskNotes({
  taskId,
  notes,
  notesError,
  canEdit,
  isReadOnly,
  onChangeNotes,
}: TaskNotesProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [caret, setCaret] = useState<number | null>(null);
  const inputRef = useRef<TextInputInstance>(null);
  const lastCursorRef = useRef<number | null>(null);
  const upload = useImageUpload(taskId, markdown => {
    const cursor = lastCursorRef.current;
    lastCursorRef.current = null;
    const notesWithImage = insertImageMarkdown(notes, markdown, cursor);
    onChangeNotes(notesWithImage);
  });
  useCaretScroll(inputRef, caret);
  const isFormatted = notes.trim() !== '' && notesError === null && !isEditing;

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <ThemedText variant="label">Notes</ThemedText>
        {canEdit && (
          <AddImageButton isUploading={upload.isUploading} onPress={upload.chooseImage} />
        )}
      </View>
      {isFormatted ? (
        <FormattedNotes
          notes={notes}
          canEdit={canEdit}
          onEdit={position => {
            setIsEditing(true);
            setCaret(position);
          }}
        />
      ) : (
        <ReadOnlyFields isReadOnly={isReadOnly}>
          <FormField
            ref={inputRef}
            label="Notes"
            isLabelShown={false}
            placeholder={canEdit ? 'Write notes in Markdown' : undefined}
            value={notes}
            errorMessage={notesError}
            isRequired={false}
            multiline
            autoFocus={isEditing}
            selection={caret === null ? undefined : { start: caret, end: caret }}
            editable={canEdit}
            focusable={canEdit}
            onChangeText={text => {
              setCaret(null);
              onChangeNotes(text);
            }}
            onSelectionChange={event => {
              lastCursorRef.current = event.nativeEvent.selection.end;
            }}
            onKeyPress={event => {
              if (event.nativeEvent.key === 'Escape') {
                inputRef.current?.blur();
              }
            }}
            onFocus={() => setIsEditing(true)}
            onBlur={() => {
              setIsEditing(false);
              setCaret(null);
            }}
          />
        </ReadOnlyFields>
      )}
      <FormErrorMessage message={canEdit ? upload.errorMessage : null} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 36,
  },
});
