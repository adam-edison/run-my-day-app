import {
  appendDurationDigit,
  deleteDurationDigit,
  formatDurationDigits,
  toDurationSeconds,
} from '@run-my-day/core/task-editor';
import { stepEstimateSecondsSchema } from '@run-my-day/core/task';
import { useState } from 'react';

export function useDurationEntry(onChoose: (estimateSeconds: number) => void) {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState<string | null>(null);
  const display = formatDurationDigits(digits);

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
      const estimate = stepEstimateSecondsSchema.safeParse(estimateSeconds);

      if (estimate.success) {
        onChoose(estimate.data);
      } else {
        setError(estimate.error.issues[0]?.message ?? null);
      }
    },
  };
}
