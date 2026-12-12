import { formatEstimate } from '@run-my-day/core/task';

import { Button } from '../../form/components/Button.component';
import { Dialog } from '../../layout/components/Dialog.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useTimeSpentEntry } from '../hooks/use-time-spent-entry.hook';
import type { StepTimeSpentDialogProps } from '../step-done.domain';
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
      />
      <Button title="Mark done" variant="primary" onPress={choose} />
      <Button title="Cancel" onPress={onClose} />
    </Dialog>
  );
}
