import { useLoopCountEntry } from '../hooks/use-loop-count-entry.hook';
import type { StepLoopCountDialogProps } from '../step-dialog.domain';
import { DigitEntryDialog } from './DigitEntryDialog.component';

export function StepLoopCountDialog({
  title = 'Step loops',
  keptDigits,
  onChoose,
  ...closeProps
}: StepLoopCountDialogProps) {
  const entry = useLoopCountEntry(keptDigits, onChoose);

  return (
    <DigitEntryDialog
      title={title}
      label="Loops"
      placeholder="Number of loops"
      entry={entry}
      {...closeProps}
    />
  );
}
