import { formatEstimate } from '@run-my-day/core/task';
import { useRef } from 'react';
import type { TextInputInstance } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { Dialog } from '../../layout/components/Dialog.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useTimeSpentEntry } from '../hooks/use-time-spent-entry.hook';
import type { StepTimeSpentDialogProps } from '../step.domain';
import { DurationKeypad } from './DurationKeypad.component';

export function StepTimeSpentDialog({
  stepTitle,
  estimateSeconds,
  onChoose,
  onClose,
}: StepTimeSpentDialogProps) {
  const { display, deleteLabel, hasDigits, typeDigit, deleteDigit, choose } = useTimeSpentEntry(
    estimateSeconds,
    onChoose
  );
  const inputRef = useRef<TextInputInstance>(null);

  return (
    <Dialog title="How long did it take?" isOpen onClose={onClose}>
      <ThemedText variant="muted">
        {`Suggested answer for ${stepTitle}: ${formatEstimate(estimateSeconds)}.`}
      </ThemedText>
      <DurationKeypad
        label="Time spent"
        display={display}
        placeholder="No time spent"
        deleteLabel={deleteLabel}
        hasDigits={hasDigits}
        onTypeDigit={typeDigit}
        onDeleteDigit={deleteDigit}
        onChoose={choose}
        inputRef={inputRef}
      />
      <Button
        title="Mark done"
        variant="primary"
        onPress={() => {
          inputRef.current?.focus();
          choose();
        }}
      />
      <Button title="Cancel" onPress={onClose} />
    </Dialog>
  );
}
