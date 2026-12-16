import { Button } from './Button.component';
import { SubmitButton } from './SubmitButton.component';
import { Dialog } from '../../layout/components/Dialog.component';
import type { DeleteConfirmationProps } from '../editor.domain';

export function DeleteConfirmation({
  title,
  isOpen,
  isDeleting,
  onConfirm,
  onCancel,
}: DeleteConfirmationProps) {
  return (
    <Dialog title={title} isOpen={isOpen} onClose={onCancel}>
      <SubmitButton
        title="Delete"
        variant="destructive"
        busyTitle="Deleting…"
        isBusy={isDeleting}
        onPress={onConfirm}
      />
      <Button title="Cancel" disabled={isDeleting} onPress={onCancel} />
    </Dialog>
  );
}
