import { useEffect, useRef } from 'react';
import type { TextInputInstance } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { DigitKeypad } from '../../task/components/DigitKeypad.component';
import { useLengthEntry } from '../../task/hooks/use-length-entry.hook';
import type { RunLengthEntryProps } from '../routine-run.domain';

const NO_DIGITS = '';

export function RunLengthEntry({ chooseLabel, isShown, onChoose }: RunLengthEntryProps) {
  const inputRef = useRef<TextInputInstance>(null);
  const { error, choose, keypadProps } = useLengthEntry(0, NO_DIGITS, onChoose);

  useEffect(() => {
    if (isShown) {
      inputRef.current?.focus();
    }
  }, [isShown]);

  return (
    <>
      <DigitKeypad {...keypadProps} label="Length" inputRef={inputRef} />
      <FormErrorMessage message={error} />
      <Button
        title={chooseLabel}
        variant="primary"
        onPress={() => {
          inputRef.current?.focus();
          choose();
        }}
      />
    </>
  );
}
