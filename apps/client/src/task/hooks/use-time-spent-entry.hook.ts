import {
  appendDurationDigit,
  deleteDurationDigit,
  formatDurationDigits,
  toDurationDigits,
  toDurationSeconds,
} from '@run-my-day/core/task-editor';
import { useState } from 'react';

export function useTimeSpentEntry(
  suggestedSeconds: number,
  onChoose: (timeSpentSeconds: number | null) => void
) {
  const [digits, setDigits] = useState(() => toDurationDigits(suggestedSeconds));
  const [isSuggested, setIsSuggested] = useState(true);

  return {
    display: digits === '' ? '' : formatDurationDigits(digits),
    deleteLabel: isSuggested ? 'Clear the suggested time' : 'Delete the last digit',
    hasDigits: digits !== '',
    typeDigit(digit: string): void {
      const typed = appendDurationDigit(isSuggested ? '' : digits, digit);
      setDigits(typed);
      setIsSuggested(false);
    },
    deleteDigit(): void {
      const remaining = isSuggested ? '' : deleteDurationDigit(digits);
      setDigits(remaining);
      setIsSuggested(false);
    },
    choose(): void {
      const timeSpentSeconds = toDurationSeconds(digits);
      onChoose(timeSpentSeconds > 0 ? timeSpentSeconds : null);
    },
  };
}
