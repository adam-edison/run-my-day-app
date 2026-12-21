import { useLoopCountEntry } from '../hooks/use-loop-count-entry.hook';
import type { StepLoopCountDialogProps } from '../step-dialog.domain';
import { DigitEntryDialog } from './DigitEntryDialog.component';

export function StepLoopCountDialog({
  title = 'Step loops',
  onChoose,
  onClose,
}: StepLoopCountDialogProps) {
  const entry = useLoopCountEntry(onChoose);

  return (
    <DigitEntryDialog
      title={title}
      label="Loops"
      placeholder="Number of loops"
      entry={entry}
      onClose={onClose}
    />
  );
}
