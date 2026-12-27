import { Button } from '../../form/components/Button.component';
import { Dialog } from '../../layout/components/Dialog.component';
import type { CompleteTaskConfirmationProps } from '../task.domain';

export function CompleteTaskConfirmation({
  isOpen,
  onChoose,
  onCancel,
}: CompleteTaskConfirmationProps) {
  return (
    <Dialog title="Complete this task?" isOpen={isOpen} onClose={onCancel}>
      <Button title="Complete all steps" variant="primary" onPress={() => onChoose('finished')} />
      <Button title="Complete task" onPress={() => onChoose('kept')} />
      <Button title="Cancel" onPress={onCancel} />
    </Dialog>
  );
}
