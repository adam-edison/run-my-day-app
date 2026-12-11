import { Button } from '../../form/components/Button.component';
import type { LeaveConfirmationProps } from '../layout.domain';
import { Dialog } from './Dialog.component';

export function LeaveConfirmation({
  isOpen,
  canSave,
  onSave,
  onDiscard,
  onCancel,
}: LeaveConfirmationProps) {
  const title = canSave ? 'Save your changes?' : 'Discard your changes?';

  return (
    <Dialog title={title} isOpen={isOpen} onClose={onCancel}>
      {canSave && <Button title="Save changes" variant="primary" onPress={onSave} />}
      <Button title="Discard changes" variant="destructive" onPress={onDiscard} />
      <Button title="Keep editing" onPress={onCancel} />
    </Dialog>
  );
}
