import { Button } from './Button.component';
import { Dialog } from '../../layout/components/Dialog.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import type { LeaveConfirmationProps } from '../form.domain';

export function LeaveConfirmation({ isOpen, reason, onLeave, onCancel }: LeaveConfirmationProps) {
  return (
    <Dialog title="Leave without your unsaved changes?" isOpen={isOpen} onClose={onCancel}>
      <ThemedText>{reason}</ThemedText>
      <Button title="Keep editing" variant="primary" onPress={onCancel} />
      <Button title="Leave without them" variant="destructive" onPress={onLeave} />
    </Dialog>
  );
}
