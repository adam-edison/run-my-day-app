import { fewerThanOneSecondMessage } from '@run-my-day/core/task';
import { useEffect, useRef, useState } from 'react';
import type { TextInputInstance } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { DigitKeypad } from '../../task/components/DigitKeypad.component';
import { useTimeSpentEntry } from '../../task/hooks/use-time-spent-entry.hook';
import type { RunLengthEntryProps } from '../routine-run.domain';

const NO_DIGITS = '';

export function RunLengthEntry({ chooseLabel, isShown, onChoose }: RunLengthEntryProps) {
  const inputRef = useRef<TextInputInstance>(null);
  const [error, setError] = useState<string | null>(null);
  const entry = useTimeSpentEntry(0, NO_DIGITS, lengthSeconds => {
    if (lengthSeconds === null) {
      setError(fewerThanOneSecondMessage);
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
    <>
      <DigitKeypad
        label="Length"
        display={entry.display}
        placeholder="00h 00m 00s"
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
        title={chooseLabel}
        variant="primary"
        onPress={() => {
          inputRef.current?.focus();
          entry.choose();
        }}
      />
    </>
  );
}
