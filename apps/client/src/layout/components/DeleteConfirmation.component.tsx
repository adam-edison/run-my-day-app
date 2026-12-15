import { Button } from '../../form/components/Button.component';
import { SubmitButton } from '../../form/components/SubmitButton.component';
import type { DeleteConfirmationProps } from '../layout.domain';
import { Dialog } from './Dialog.component';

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
