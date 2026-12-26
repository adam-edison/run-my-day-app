import { appendLoopCountDigit, deleteLastDigit } from '@run-my-day/core/task-editor';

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
  const entry = {
    digits: draft,
    display: draft,
    hasDigits: draft !== '',
    error,
    typeDigit(digit: string): void {
      const typed = appendLoopCountDigit(draft, digit);
      onChange(typed);
    },
    deleteDigit(): void {
      const remaining = deleteLastDigit(draft);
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
