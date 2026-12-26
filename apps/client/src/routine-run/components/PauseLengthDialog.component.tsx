import { useEffect, useRef, useState } from 'react';
import type { TextInputInstance } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { Dialog } from '../../layout/components/Dialog.component';
import { DigitKeypad } from '../../task/components/DigitKeypad.component';
import { useTimeSpentEntry } from '../../task/hooks/use-time-spent-entry.hook';
import type { PauseLengthDialogProps } from '../routine-run.domain';

const SUGGESTED_SECONDS = 5 * 60;

export function PauseLengthDialog({ onChoose, onClose }: PauseLengthDialogProps) {
  const inputRef = useRef<TextInputInstance>(null);
  const [error, setError] = useState<string | null>(null);
  const [isShown, setIsShown] = useState(false);
  const entry = useTimeSpentEntry(SUGGESTED_SECONDS, null, lengthSeconds => {
    if (lengthSeconds === null) {
      setError('Enter at least 1 second.');
    } else {
      onChoose(lengthSeconds);
    }
  });

  useEffect(() => {
    if (isShown) {
      inputRef.current?.focus();
    }
  }, [isShown]);

  return (
    <Dialog title="Pause for" isOpen onShow={() => setIsShown(true)} onClose={onClose}>
      <DigitKeypad
        label="Length"
        display={entry.display}
        placeholder="00h 00m 00s"
        deleteLabel={entry.deleteLabel}
        hasDigits={entry.hasDigits}
        onTypeDigit={digit => {
          entry.typeDigit(digit);
          setError(null);
        }}
        onDeleteDigit={entry.deleteDigit}
        onChoose={entry.choose}
        inputRef={inputRef}
      />
      <FormErrorMessage message={error} />
      <Button
        title="Pause"
        variant="primary"
        onPress={() => {
          inputRef.current?.focus();
          entry.choose();
        }}
      />
    </Dialog>
  );
}
