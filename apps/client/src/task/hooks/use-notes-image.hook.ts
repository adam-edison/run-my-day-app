import { insertImageMarkdown } from '@run-my-day/core/task-image';
import { useRef } from 'react';

import { useImageUpload } from '../../task-image/hooks/use-image-upload.hook';
import type { TaskEditorControls } from '../open-task.domain';

export function useNotesImage(taskId: string, { state, changeNotes }: TaskEditorControls) {
  const lastCursorRef = useRef<number | null>(null);
  const upload = useImageUpload(taskId, markdown => {
    const cursor = lastCursorRef.current;
    lastCursorRef.current = null;
    const notesWithImage = insertImageMarkdown(state.notes, markdown, cursor);
    changeNotes(notesWithImage);
  });

  return {
    ...upload,
    moveCursor(cursor: number): void {
      lastCursorRef.current = cursor;
    },
  };
}
