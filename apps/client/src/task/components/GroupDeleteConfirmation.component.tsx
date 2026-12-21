import { Button } from '../../form/components/Button.component';
import { Dialog } from '../../layout/components/Dialog.component';
import type { GroupDeleteConfirmationProps } from '../step-dialog.domain';

export function GroupDeleteConfirmation({
  message,
  onConfirm,
  onCancel,
}: GroupDeleteConfirmationProps) {
  return (
    <Dialog title={message} isOpen={message !== ''} isDismissible onClose={onCancel}>
      <Button title="Delete" variant="primary" onPress={onConfirm} />
      <Button title="Cancel" onPress={onCancel} />
    </Dialog>
  );
}
