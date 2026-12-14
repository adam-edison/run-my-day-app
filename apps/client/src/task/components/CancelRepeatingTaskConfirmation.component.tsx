import { Button } from '../../form/components/Button.component';
import { Dialog } from '../../layout/components/Dialog.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import type { CancelRepeatingTaskConfirmationProps } from '../task.domain';

export function CancelRepeatingTaskConfirmation({
  isOpen,
  onConfirm,
  onCancel,
}: CancelRepeatingTaskConfirmationProps) {
  return (
    <Dialog title="Cancel this recurring task?" isOpen={isOpen} isDismissible onClose={onCancel}>
      <ThemedText>The repeat ends, and the task will not come back.</ThemedText>
      <Button title="Cancel task" variant="destructive" onPress={onConfirm} />
      <Button title="Keep task" onPress={onCancel} />
    </Dialog>
  );
}
