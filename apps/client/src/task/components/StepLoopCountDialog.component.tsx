import { useLoopCountEntry } from '../hooks/use-loop-count-entry.hook';
import type { StepLoopCountDialogProps } from '../step-dialog.domain';
import { DigitEntryDialog } from './DigitEntryDialog.component';

export function StepLoopCountDialog({
  title = 'Step loops',
  detail,
  keptDigits,
  onChoose,
  ...closeProps
}: StepLoopCountDialogProps) {
  const entry = useLoopCountEntry(keptDigits, onChoose);

  return (
    <DigitEntryDialog
      title={title}
      detail={detail}
      label="Loops"
      placeholder="Number of loops"
      entry={entry}
      {...closeProps}
    />
  );
}
