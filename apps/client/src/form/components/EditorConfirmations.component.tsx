import { DeleteConfirmation } from './DeleteConfirmation.component';
import { LeaveConfirmation } from './LeaveConfirmation.component';
import { UNSAVED_REASONS } from '../autosave.messages';
import type { EditorConfirmationsProps } from '../editor.domain';

export function EditorConfirmations({
  deleteTitle,
  phase,
  saveStatus,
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
        reason={UNSAVED_REASONS[saveStatus]}
        onLeave={onLeave}
        onCancel={onCancelLeave}
      />
    </>
  );
}
