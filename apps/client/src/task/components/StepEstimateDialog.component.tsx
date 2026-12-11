import { useDurationEntry } from '../hooks/use-duration-entry.hook';
import type { StepEstimateDialogProps } from '../task.domain';
import { DigitEntryDialog } from './DigitEntryDialog.component';

export function StepEstimateDialog({ onChoose, onClose }: StepEstimateDialogProps) {
  const entry = useDurationEntry(onChoose);
  return <DigitEntryDialog title="Step length" label="Length" entry={entry} onClose={onClose} />;
}
