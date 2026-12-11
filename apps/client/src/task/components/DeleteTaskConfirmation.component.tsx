import { Button } from '../../form/components/Button.component';
import { SubmitButton } from '../../form/components/SubmitButton.component';
import { Dialog } from '../../layout/components/Dialog.component';
import type { DeleteTaskConfirmationProps } from '../task.domain';

export function DeleteTaskConfirmation({
  isOpen,
  isDeleting,
  onConfirm,
  onCancel,
}: DeleteTaskConfirmationProps) {
  return (
    <Dialog title="Delete this task?" isOpen={isOpen} onClose={onCancel}>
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
