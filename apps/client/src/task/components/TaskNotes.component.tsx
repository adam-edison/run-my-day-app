import { useRef, useState } from 'react';
import type { TextInputInstance } from 'react-native';

import { FormField } from '../../form/components/FormField.component';
import { ReadOnlyFields } from '../../form/components/ReadOnlyFields.component';
import { useCaretScroll } from '../../form/hooks/use-caret-scroll.hook';
import type { TaskNotesProps } from '../notes.domain';
import { FormattedNotes } from './FormattedNotes.component';

export function TaskNotes({
  notes,
  notesError,
  canEdit,
  isReadOnly,
  onChangeNotes,
}: TaskNotesProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [caret, setCaret] = useState<number | null>(null);
  const inputRef = useRef<TextInputInstance>(null);
  useCaretScroll(inputRef, caret);
  const isFormatted = notes.trim() !== '' && notesError === null && !isEditing;

  if (isFormatted) {
    return (
      <FormattedNotes
        notes={notes}
        canEdit={canEdit}
        onEdit={position => {
          setIsEditing(true);
          setCaret(position);
        }}
      />
    );
  }

  return (
    <ReadOnlyFields isReadOnly={isReadOnly}>
      <FormField
        ref={inputRef}
        label="Notes"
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
  );
}
