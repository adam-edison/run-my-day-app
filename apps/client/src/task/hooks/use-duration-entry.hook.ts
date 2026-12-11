import {
  appendDurationDigit,
  deleteDurationDigit,
  toDurationParts,
  toDurationSeconds,
} from '@run-my-day/core/task-editor';
import { useState } from 'react';

export function useDurationEntry(onChoose: (estimateSeconds: number) => void) {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { hours, minutes, seconds } = toDurationParts(digits);
  const display = `${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;

  return {
    display,
    hasDigits: digits !== '',
    error,
    typeDigit(digit: string): void {
      const typed = appendDurationDigit(digits, digit);
      setDigits(typed);
      setError(null);
    },
    deleteDigit(): void {
      const remaining = deleteDurationDigit(digits);
      setDigits(remaining);
    },
    choose(): void {
      const estimateSeconds = toDurationSeconds(digits);

      if (estimateSeconds > 0) {
        onChoose(estimateSeconds);
      } else {
        setError('Enter at least 1 second.');
      }
    },
  };
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}
