import type { useCommentImage } from '../task-comment/hooks/use-comment-image.hook';
import type { TaskCommentControls } from '../task-comment/task-comment.domain';
import type { useNotesImage } from './hooks/use-notes-image.hook';
import type { useTaskEditor } from './hooks/use-task-editor.hook';

export type TaskEditorControls = ReturnType<typeof useTaskEditor>;

export interface OpenTask {
  id: string;
  editor: TaskEditorControls;
  comments: TaskCommentControls;
  notesImage: ReturnType<typeof useNotesImage>;
  commentImage: ReturnType<typeof useCommentImage>;
}
