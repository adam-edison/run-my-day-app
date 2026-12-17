import { DeleteConfirmation } from './DeleteConfirmation.component';
import { LeaveConfirmation } from './LeaveConfirmation.component';
import { FIELD_ERROR_LEAVE_REASON } from '../autosave.messages';
import type { EditorConfirmationsProps } from '../editor.domain';

export function EditorConfirmations({
  deleteTitle,
  phase,
  onConfirmDelete,
  onCancelDelete,
  onLeave,
  onCancelLeave,
}: EditorConfirmationsProps) {
  const isDeleting = phase === 'deleting';

  return (
    <>
      <DeleteConfirmation
        title={deleteTitle}
        isOpen={phase === 'confirmingDelete' || isDeleting}
        isDeleting={isDeleting}
        onConfirm={onConfirmDelete}
        onCancel={onCancelDelete}
      />
      <LeaveConfirmation
        isOpen={phase === 'confirmingLeave'}
        reason={FIELD_ERROR_LEAVE_REASON}
        onLeave={onLeave}
        onCancel={onCancelLeave}
      />
    </>
  );
}
