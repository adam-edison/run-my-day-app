import { Sheet } from '../../layout/components/Sheet.component';
import type { StepSplitSheetProps } from '../step-split.domain';
import { toSplitTitle } from '../step-split.messages';
import { StepSplitForm } from './StepSplitForm.component';

export function StepSplitSheet({ step, limit, onSplit, onClose }: StepSplitSheetProps) {
  return (
    <Sheet title={step === null ? '' : toSplitTitle(step)} isOpen={step !== null} onClose={onClose}>
      {step !== null && <StepSplitForm step={step} limit={limit} onSplit={onSplit} />}
    </Sheet>
  );
}
