import { Button } from '../../form/components/Button.component';
import { Dialog } from '../../layout/components/Dialog.component';
import type { CompleteTaskConfirmationProps } from '../task.domain';

export function CompleteTaskConfirmation({
  isOpen,
  onConfirm,
  onCancel,
}: CompleteTaskConfirmationProps) {
  return (
    <Dialog
      title="Complete all steps of this task?"
      isOpen={isOpen}
      isDismissible
      onClose={onCancel}
    >
      <Button title="Complete all steps" variant="primary" onPress={onConfirm} />
      <Button title="Cancel" onPress={onCancel} />
    </Dialog>
  );
}
