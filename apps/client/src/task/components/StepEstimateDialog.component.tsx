import { useRef } from 'react';
import type { TextInputInstance } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { Dialog } from '../../layout/components/Dialog.component';
import { useDurationEntry } from '../hooks/use-duration-entry.hook';
import type { StepEstimateDialogProps } from '../step.domain';
import { DurationKeypad } from './DurationKeypad.component';

export function StepEstimateDialog({ onChoose, onClose }: StepEstimateDialogProps) {
  const { display, hasDigits, error, typeDigit, deleteDigit, choose } = useDurationEntry(onChoose);
  const inputRef = useRef<TextInputInstance>(null);

  return (
    <Dialog title="Step length" isOpen onClose={onClose}>
      <DurationKeypad
        label="Length"
        display={display}
        hasDigits={hasDigits}
        onTypeDigit={typeDigit}
        onDeleteDigit={deleteDigit}
        onChoose={choose}
        inputRef={inputRef}
      />
      <FormErrorMessage message={error} />
      <Button
        title="OK"
        variant="primary"
        onPress={() => {
          inputRef.current?.focus();
          choose();
        }}
      />
      <Button title="Cancel" onPress={onClose} />
    </Dialog>
  );
}
