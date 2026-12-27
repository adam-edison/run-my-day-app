import { insertImageMarkdown } from '@run-my-day/core/task-image';
import { useRef } from 'react';

import { useImageUpload } from '../../task-image/hooks/use-image-upload.hook';
import { NOTES_PLACE, type NoteHeaderControls } from '../notes.domain';
import type { TaskEditorControls } from '../open-task.domain';

export function useNotesImage(
  taskId: string,
  { state, changeNotes }: TaskEditorControls,
  headers: NoteHeaderControls
) {
  const lastCursorRef = useRef<number | null>(null);
  const upload = useImageUpload(taskId, markdown => {
    const cursor = lastCursorRef.current;
    lastCursorRef.current = null;
    const notesWithImage = insertImageMarkdown(state.notes, markdown, cursor);
    const notesHeaders = headers.toTextHeaders({ place: NOTES_PLACE, text: state.notes });
    notesHeaders.startEdit();
    notesHeaders.changeText(notesWithImage);
    changeNotes(notesWithImage);
  });

  return {
    ...upload,
    moveCursor(cursor: number): void {
      lastCursorRef.current = cursor;
    },
  };
}
