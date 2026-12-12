import { DigitEntryDialog } from '../../task/components/DigitEntryDialog.component';
import { useLoopCountEntry } from '../../task/hooks/use-loop-count-entry.hook';
import type { EntryLoopCountDialogProps } from '../routine.domain';

export function EntryLoopCountDialog({ onChoose, onClose }: EntryLoopCountDialogProps) {
  const entry = useLoopCountEntry(onChoose);

  return (
    <DigitEntryDialog
      title="Entry loops"
      label="Loops"
      placeholder="Number of loops"
      entry={entry}
      onClose={onClose}
    />
  );
}
