import { Button } from '../../form/components/Button.component';
import { Dialog } from '../../layout/components/Dialog.component';
import type { LeaveTaskConfirmationProps } from '../task.domain';

export function LeaveTaskConfirmation({
  isOpen,
  canSave,
  onSave,
  onDiscard,
  onCancel,
}: LeaveTaskConfirmationProps) {
  const title = canSave ? 'Save your changes?' : 'Discard your changes?';

  return (
    <Dialog title={title} isOpen={isOpen} onClose={onCancel}>
      {canSave && <Button title="Save changes" variant="primary" onPress={onSave} />}
      <Button title="Discard changes" variant="destructive" onPress={onDiscard} />
      <Button title="Keep editing" onPress={onCancel} />
    </Dialog>
  );
}
