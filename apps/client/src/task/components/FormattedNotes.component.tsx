import { toNoteBlocks } from '@run-my-day/core/task-notes';
import { useMemo } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { useEditEndScroll } from '../hooks/use-edit-end-scroll.hook';
import { useNotesCaret } from '../hooks/use-notes-caret.hook';
import { NoteHeadersContext } from '../note-headers.context';
import { NotesSourceContext } from '../notes-source.context';
import type { FormattedNotesProps } from '../notes.domain';
import { NoteBlocks } from './NoteBlocks.component';

export function FormattedNotes({
  label,
  notes,
  headers,
  editEnd,
  canEdit,
  onEdit,
}: FormattedNotesProps) {
  const blocks = useMemo(() => toNoteBlocks(notes), [notes]);
  const { sources, findCaret } = useNotesCaret(notes);
  const regionRef = useEditEndScroll(sources, editEnd);

  return (
    <Pressable
      ref={regionRef}
      role="region"
      aria-label={label}
      tabIndex={canEdit ? 0 : -1}
      disabled={!canEdit}
      style={styles.notes}
      onPress={event => {
        const caret = findCaret(event);
        onEdit(caret);
      }}
    >
      <NotesSourceContext value={sources}>
        <NoteHeadersContext value={headers}>
          <NoteBlocks blocks={blocks} />
        </NoteHeadersContext>
      </NotesSourceContext>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  notes: { paddingHorizontal: 15, paddingVertical: 9 },
});
