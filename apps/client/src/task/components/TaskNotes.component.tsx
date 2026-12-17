import { useState } from 'react';

import { FormField } from '../../form/components/FormField.component';
import { ReadOnlyFields } from '../../form/components/ReadOnlyFields.component';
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
  const [isCaretAtEnd, setIsCaretAtEnd] = useState(false);
  const isFormatted = notes.trim() !== '' && notesError === null && !isEditing;
  const end = notes.length;

  if (isFormatted) {
    return (
      <FormattedNotes
        notes={notes}
        canEdit={canEdit}
        onEdit={() => {
          setIsEditing(true);
          setIsCaretAtEnd(true);
        }}
      />
    );
  }

  return (
    <ReadOnlyFields isReadOnly={isReadOnly}>
      <FormField
        label="Notes"
        placeholder={canEdit ? 'Write notes in Markdown' : undefined}
        value={notes}
        errorMessage={notesError}
        isRequired={false}
        multiline
        autoFocus={isEditing}
        selection={isCaretAtEnd ? { start: end, end } : undefined}
        editable={canEdit}
        focusable={canEdit}
        onChangeText={text => {
          setIsCaretAtEnd(false);
          onChangeNotes(text);
        }}
        onFocus={() => setIsEditing(true)}
        onBlur={() => {
          setIsEditing(false);
          setIsCaretAtEnd(false);
        }}
      />
    </ReadOnlyFields>
  );
}
