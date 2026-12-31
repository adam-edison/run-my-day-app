import { maxBufferMinutes } from '@run-my-day/core/block';
import { useState } from 'react';

import { isWholeNumberBetween } from '../../form/whole-number.helpers';
import { BUFFER_ERROR } from '../block.messages';

export function useBufferDialog(bufferMinutes: number, onSave: (minutes: number) => void) {
  const [isOpen, setIsOpen] = useState(false);
  const [text, setText] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  return {
    open(): void {
      setText(`${bufferMinutes}`);
      setErrorMessage(null);
      setIsOpen(true);
    },
    dialogProps: {
      isOpen,
      text,
      errorMessage,
      onChange(value: string): void {
        setText(value);
        setErrorMessage(null);
      },
      onClose: () => setIsOpen(false),
      onSave(): void {
        const typed = text.trim();

        if (!isWholeNumberBetween(typed, 0, maxBufferMinutes)) {
          setErrorMessage(BUFFER_ERROR);
          return;
        }

        const minutes = Number(typed);
        onSave(minutes);
        setIsOpen(false);
      },
    },
  };
}
