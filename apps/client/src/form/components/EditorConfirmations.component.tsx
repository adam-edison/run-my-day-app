import { DeleteConfirmation } from './DeleteConfirmation.component';
import { LeaveConfirmation } from './LeaveConfirmation.component';
import { FIELD_ERROR_LEAVE_REASON } from '../autosave.messages';
import type { EditorConfirmationsProps } from '../editor.domain';

export function EditorConfirmations({
  archiveTitle,
  phase,
  onConfirmArchive,
  onCancelArchive,
  onLeave,
  onCancelLeave,
}: EditorConfirmationsProps) {
  const isArchiving = phase === 'archiving';

  return (
    <>
      <DeleteConfirmation
        title={archiveTitle}
        actionTitle="Archive"
        busyTitle="Archiving…"
        isOpen={phase === 'confirmingArchive' || isArchiving}
        isDeleting={isArchiving}
        onConfirm={onConfirmArchive}
        onCancel={onCancelArchive}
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
