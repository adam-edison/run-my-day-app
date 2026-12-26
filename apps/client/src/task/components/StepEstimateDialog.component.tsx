import { useDurationEntry } from '../hooks/use-duration-entry.hook';
import type { StepEstimateDialogProps } from '../step-dialog.domain';
import { DigitEntryDialog } from './DigitEntryDialog.component';

export function StepEstimateDialog({
  keptDigits,
  onChoose,
  ...closeProps
}: StepEstimateDialogProps) {
  const entry = useDurationEntry(keptDigits, onChoose);
  return <DigitEntryDialog title="Step length" label="Length" entry={entry} {...closeProps} />;
}
