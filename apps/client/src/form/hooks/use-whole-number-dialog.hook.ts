import { useState } from 'react';

import type { WholeNumberDialogInput } from '../number-dialog.domain';
import { isWholeNumberBetween } from '../whole-number.helpers';

export function useWholeNumberDialog({ value, largestValue, onSave }: WholeNumberDialogInput) {
  const [isOpen, setIsOpen] = useState(false);
  const [text, setText] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  return {
    open(): void {
      setText(`${value}`);
      setErrorMessage(null);
      setIsOpen(true);
    },
    dialogProps: {
      isOpen,
      text,
      errorMessage,
      onChange(changed: string): void {
        setText(changed);
        setErrorMessage(null);
      },
      onClose: () => setIsOpen(false),
      onSave(): void {
        const typed = text.trim();

        if (!isWholeNumberBetween(typed, 0, largestValue)) {
          setErrorMessage(`Use a number from 0 to ${largestValue}.`);
          return;
        }

        const number = Number(typed);
        onSave(number);
        setIsOpen(false);
      },
    },
  };
}
