import { fewerThanOneSecondMessage } from '@run-my-day/core/task';
import { useState } from 'react';

import { useTimeSpentEntry } from './use-time-spent-entry.hook';

export function useLengthEntry(
  suggestedSeconds: number,
  keptDigits: string | null,
  onChoose: (lengthSeconds: number) => void
) {
  const [error, setError] = useState<string | null>(null);
  const entry = useTimeSpentEntry(suggestedSeconds, keptDigits, lengthSeconds => {
    if (lengthSeconds === null) {
      setError(fewerThanOneSecondMessage);
    } else {
      onChoose(lengthSeconds);
    }
  });

  return {
    error,
    choose: entry.choose,
    keypadProps: {
      display: entry.display,
      placeholder: '00h 00m 00s',
      deleteLabel: entry.deleteLabel,
      hasDigits: entry.hasDigits,
      onTypeDigit(digit: string): void {
        entry.typeDigit(digit);
        setError(null);
      },
      onDeleteDigit: entry.deleteDigit,
      onChoose: entry.choose,
    },
  };
}
