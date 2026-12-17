import { DeleteConfirmation } from './DeleteConfirmation.component';
import type { EditorConfirmationsProps } from '../editor.domain';

export function EditorConfirmations({
  deleteTitle,
  phase,
  onConfirmDelete,
  onCancelDelete,
}: EditorConfirmationsProps) {
  const isDeleting = phase === 'deleting';

  return (
    <DeleteConfirmation
      title={deleteTitle}
      isOpen={phase === 'confirmingDelete' || isDeleting}
      isDeleting={isDeleting}
      onConfirm={onConfirmDelete}
      onCancel={onCancelDelete}
    />
  );
}
