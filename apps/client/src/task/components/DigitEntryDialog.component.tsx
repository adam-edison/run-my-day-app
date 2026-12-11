import { Button } from '../../form/components/Button.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { Dialog } from '../../layout/components/Dialog.component';
import type { DigitEntryDialogProps } from '../task.domain';
import { DurationKeypad } from './DurationKeypad.component';

export function DigitEntryDialog({
  title,
  label,
  placeholder,
  entry,
  onClose,
}: DigitEntryDialogProps) {
  return (
    <Dialog title={title} isOpen onClose={onClose}>
      <DurationKeypad
        label={label}
        display={entry.display}
        placeholder={placeholder}
        hasDigits={entry.hasDigits}
        onTypeDigit={entry.typeDigit}
        onDeleteDigit={entry.deleteDigit}
        onChoose={entry.choose}
      />
      <FormErrorMessage message={entry.error} />
      <Button title="OK" variant="primary" onPress={entry.choose} />
      <Button title="Cancel" onPress={onClose} />
    </Dialog>
  );
}
