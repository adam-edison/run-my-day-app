import { deleteLastDigit } from '@run-my-day/core/task-editor';
import { useState } from 'react';

import type { DigitEntry, DigitEntryRules } from '../step-dialog.domain';

export function useDigitEntry(
  { appendDigit, toDisplay, toValue, schema }: DigitEntryRules,
  onChoose: (value: number) => void
): DigitEntry {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState<string | null>(null);
  const display = toDisplay(digits);

  return {
    display,
    hasDigits: digits !== '',
    error,
    typeDigit(digit: string): void {
      const typed = appendDigit(digits, digit);
      setDigits(typed);
      setError(null);
    },
    deleteDigit(): void {
      const remaining = deleteLastDigit(digits);
      setDigits(remaining);
    },
    choose(): void {
      const value = toValue(digits);
      const result = schema.safeParse(value);

      if (result.success) {
        onChoose(result.data);
      } else {
        setError(result.error.issues[0]?.message ?? null);
      }
    },
  };
}
