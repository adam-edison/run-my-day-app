import { Button } from '../../form/components/Button.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { Dialog } from '../../layout/components/Dialog.component';
import { useDurationEntry } from '../hooks/use-duration-entry.hook';
import type { StepEstimateDialogProps } from '../step.domain';
import { DurationKeypad } from './DurationKeypad.component';

export function StepEstimateDialog({ onChoose, onClose }: StepEstimateDialogProps) {
  const { display, hasDigits, error, typeDigit, deleteDigit, choose } = useDurationEntry(onChoose);

  return (
    <Dialog title="Step length" isOpen onClose={onClose}>
      <DurationKeypad
        label="Length"
        display={display}
        hasDigits={hasDigits}
        onTypeDigit={typeDigit}
        onDeleteDigit={deleteDigit}
        onChoose={choose}
      />
      <FormErrorMessage message={error} />
      <Button title="OK" variant="primary" onPress={choose} />
      <Button title="Cancel" onPress={onClose} />
    </Dialog>
  );
}
