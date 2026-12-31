import { useRef } from 'react';
import type { TextInputInstance } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { Dialog } from '../../layout/components/Dialog.component';
import { DigitDialogButtons } from '../../task/components/DigitDialogButtons.component';
import { DigitKeypad } from '../../task/components/DigitKeypad.component';
import { useLengthEntry } from '../../task/hooks/use-length-entry.hook';
import type { WarningLengthDialogProps } from '../block.domain';

export function WarningLengthDialog({ warningSeconds, onSave, onClose }: WarningLengthDialogProps) {
  const inputRef = useRef<TextInputInstance>(null);
  const { error, choose, keypadProps } = useLengthEntry(warningSeconds, null, onSave);

  return (
    <Dialog title="How long before" isOpen onClose={onClose}>
      <DigitKeypad {...keypadProps} label="How long before" inputRef={inputRef} />
      <FormErrorMessage message={error} />
      <DigitDialogButtons okTitle="Save" inputRef={inputRef} onChoose={choose} onClose={onClose} />
    </Dialog>
  );
}
