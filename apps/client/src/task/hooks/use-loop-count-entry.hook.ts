import { appendLoopCountDigit, deleteDurationDigit } from '@run-my-day/core/task-editor';
import { useState } from 'react';

export function useLoopCountEntry(onChoose: (loopCount: number) => void) {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState<string | null>(null);

  return {
    display: digits,
    hasDigits: digits !== '',
    error,
    typeDigit(digit: string): void {
      const typed = appendLoopCountDigit(digits, digit);
      setDigits(typed);
      setError(null);
    },
    deleteDigit(): void {
      const remaining = deleteDurationDigit(digits);
      setDigits(remaining);
    },
    choose(): void {
      const loopCount = Number(digits);

      if (loopCount > 0) {
        onChoose(loopCount);
      } else {
        setError('Enter at least 1 loop.');
      }
    },
  };
}
