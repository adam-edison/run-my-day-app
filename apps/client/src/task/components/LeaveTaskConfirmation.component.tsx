import { Button } from '../../form/components/Button.component';
import { Dialog } from '../../layout/components/Dialog.component';
import type { LeaveTaskConfirmationProps } from '../task.domain';

export function LeaveTaskConfirmation({
  isOpen,
  onSave,
  onDiscard,
  onCancel,
}: LeaveTaskConfirmationProps) {
  return (
    <Dialog title="Save your changes?" isOpen={isOpen} onClose={onCancel}>
      <Button title="Save changes" variant="primary" onPress={onSave} />
      <Button title="Discard changes" variant="destructive" onPress={onDiscard} />
      <Button title="Keep editing" onPress={onCancel} />
    </Dialog>
  );
}
