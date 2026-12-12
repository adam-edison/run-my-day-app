import { Button } from '../../form/components/Button.component';
import { Dialog } from '../../layout/components/Dialog.component';
import type { DeleteStepsConfirmationProps } from '../task.domain';

export function DeleteStepsConfirmation({
  stepCount,
  isOpen,
  onConfirm,
  onCancel,
}: DeleteStepsConfirmationProps) {
  const title = stepCount === 1 ? 'Delete 1 step?' : `Delete ${stepCount} steps?`;

  return (
    <Dialog title={title} isOpen={isOpen} onClose={onCancel}>
      <Button title="Delete" variant="destructive" onPress={onConfirm} />
      <Button title="Cancel" onPress={onCancel} />
    </Dialog>
  );
}
