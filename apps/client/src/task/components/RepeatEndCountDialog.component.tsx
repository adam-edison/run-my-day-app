import { appendLoopCountDigit, deleteLastDigit } from '@run-my-day/core/task-editor';
import { useState } from 'react';

import type { RepeatEndCountDialogProps } from '../repeat.domain';
import { DigitEntryDialog } from './DigitEntryDialog.component';

export function RepeatEndCountDialog({
  draft,
  error,
  onChange,
  onSet,
  onClose,
  onPressOutside,
}: RepeatEndCountDialogProps) {
  const [isUntouched, setIsUntouched] = useState(true);
  const entry = {
    digits: draft,
    display: draft,
    hasDigits: draft !== '',
    error,
    typeDigit(digit: string): void {
      const typed = appendLoopCountDigit(isUntouched ? '' : draft, digit);
      setIsUntouched(false);
      onChange(typed);
    },
    deleteDigit(): void {
      const remaining = deleteLastDigit(draft);
      setIsUntouched(false);
      onChange(remaining);
    },
    choose: onSet,
  };

  return (
    <DigitEntryDialog
      title="Number of times"
      detail="Choose the repeat count"
      label="Number of times"
      placeholder="Type a number"
      okTitle="Set"
      entry={entry}
      onClose={onClose}
      onLeave={onPressOutside}
    />
  );
}
