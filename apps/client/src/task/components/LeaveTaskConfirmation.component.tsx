import { Button } from '../../form/components/Button.component';
import { Dialog } from '../../layout/components/Dialog.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import type { LeaveTaskConfirmationProps } from '../task.domain';

export function LeaveTaskConfirmation({
  isOpen,
  reason,
  onLeave,
  onCancel,
}: LeaveTaskConfirmationProps) {
  return (
    <Dialog title="Leave without your unsaved changes?" isOpen={isOpen} onClose={onCancel}>
      <ThemedText>{reason}</ThemedText>
      <Button title="Keep editing" variant="primary" onPress={onCancel} />
      <Button title="Leave without them" variant="destructive" onPress={onLeave} />
    </Dialog>
  );
}
