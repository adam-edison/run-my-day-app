import { EditorConfirmations } from '../../form/components/EditorConfirmations.component';
import { LeaveConfirmation } from '../../form/components/LeaveConfirmation.component';
import { useCommentImage } from '../../task-comment/hooks/use-comment-image.hook';
import { useTaskComments } from '../../task-comment/hooks/use-task-comments.hook';
import { UNSAVED_COMMENT_LEAVE_REASON } from '../../task-comment/task-comment.messages';
import { useNoteHeaders } from '../hooks/use-note-headers.hook';
import { useNotesImage } from '../hooks/use-notes-image.hook';
import { useTaskEditor } from '../hooks/use-task-editor.hook';
import { TaskEditorContext } from '../task-editor.context';
import type { TaskEditorProviderProps } from '../task.domain';

export function TaskEditorProvider({ id, onDone, children }: TaskEditorProviderProps) {
  const comments = useTaskComments(id);
  const editor = useTaskEditor(id, onDone, comments);
  const headers = useNoteHeaders();
  const notesImage = useNotesImage(id, editor, headers);
  const commentImage = useCommentImage(id, comments, headers);

  return (
    <TaskEditorContext value={{ id, editor, comments, headers, notesImage, commentImage }}>
      {children}
      <EditorConfirmations
        archiveTitle="Archive this task?"
        phase={editor.state.phase}
        onConfirmArchive={editor.confirmArchive}
        onCancelArchive={editor.cancelArchive}
        onLeave={editor.leaveWithoutChange}
        onCancelLeave={editor.cancelLeave}
      />
      <LeaveConfirmation
        isOpen={comments.state.isConfirmingLeave}
        reason={UNSAVED_COMMENT_LEAVE_REASON}
        onLeave={editor.leaveWithoutChange}
        onCancel={editor.cancelLeave}
      />
    </TaskEditorContext>
  );
}
