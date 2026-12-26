import { useEffect, useRef, useState } from 'react';
import type { TextInputInstance } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { Dialog } from '../../layout/components/Dialog.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import type { DigitEntryDialogProps } from '../step-dialog.domain';
import { DigitDialogButtons } from './DigitDialogButtons.component';
import { DigitKeypad } from './DigitKeypad.component';

export function DigitEntryDialog({
  title,
  detail = '',
  label,
  placeholder,
  okTitle = 'OK',
  entry,
  onClose,
  onLeave,
}: DigitEntryDialogProps) {
  const inputRef = useRef<TextInputInstance>(null);
  const [isShown, setIsShown] = useState(false);

  useEffect(() => {
    if (isShown) {
      inputRef.current?.focus();
    }
  }, [isShown]);

  return (
    <Dialog
      title={title}
      isOpen
      onShow={() => setIsShown(true)}
      onClose={onClose}
      onPressOutside={() => onLeave(entry.digits)}
    >
      {detail !== '' && <ThemedText variant="muted">{detail}</ThemedText>}
      <DigitKeypad
        label={label}
        display={entry.display}
        placeholder={placeholder}
        hasDigits={entry.hasDigits}
        onTypeDigit={entry.typeDigit}
        onDeleteDigit={entry.deleteDigit}
        onChoose={entry.choose}
        inputRef={inputRef}
      />
      <FormErrorMessage message={entry.error} />
      <DigitDialogButtons
        okTitle={okTitle}
        inputRef={inputRef}
        onChoose={entry.choose}
        onClose={onClose}
      />
    </Dialog>
  );
}
