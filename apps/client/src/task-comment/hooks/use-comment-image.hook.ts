import { insertImageMarkdown } from '@run-my-day/core/task-image';
import { useRef } from 'react';

import { useImageUpload } from '../../task-image/hooks/use-image-upload.hook';
import type { NoteHeaderControls } from '../../task/notes.domain';
import type { CommentCursor, TaskCommentControls } from '../task-comment.domain';

export function useCommentImage(
  taskId: string,
  comments: TaskCommentControls,
  headers: NoteHeaderControls
) {
  const cursorRef = useRef<CommentCursor | null>(null);
  const imagePlaceRef = useRef<CommentCursor | null>(null);
  const upload = useImageUpload(taskId, markdown => {
    const place = imagePlaceRef.current;
    imagePlaceRef.current = null;
    const row = comments.state.rows.find(({ key }) => key === place?.key);

    if (place === null || row === undefined) {
      comments.startComment(markdown);
      return;
    }

    const textWithImage = insertImageMarkdown(row.text, markdown, place.cursor);
    const rowHeaders = headers.toTextHeaders({ place: row.key, text: row.text });
    rowHeaders.startEdit();
    rowHeaders.changeText(textWithImage);
    comments.changeText(row.key, textWithImage, 'tapped');
  });

  return {
    ...upload,
    moveCursor(place: CommentCursor | null): void {
      cursorRef.current = place;
    },
    holdPlace(): void {
      imagePlaceRef.current = cursorRef.current;
    },
  };
}
