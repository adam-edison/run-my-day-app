import type { NoteSource } from '@run-my-day/core/task-notes';
import { useContext } from 'react';

import { NotesSourceContext } from '../notes-source.context';

export function useNoteSourceRef() {
  const sources = useContext(NotesSourceContext);

  return (source: NoteSource) => (element: object | null) => {
    if (element !== null) {
      sources?.set(element, source);
    }
  };
}
