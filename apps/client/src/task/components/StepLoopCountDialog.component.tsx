import { useLoopCountEntry } from '../hooks/use-loop-count-entry.hook';
import type { StepLoopCountDialogProps } from '../task.domain';
import { DigitEntryDialog } from './DigitEntryDialog.component';

export function StepLoopCountDialog({ onChoose, onClose }: StepLoopCountDialogProps) {
  const entry = useLoopCountEntry(onChoose);

  return (
    <DigitEntryDialog
      title="Step loops"
      label="Loops"
      placeholder="Number of loops"
      entry={entry}
      onClose={onClose}
    />
  );
}
