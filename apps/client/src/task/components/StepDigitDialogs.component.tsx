import { useKeptDigits } from '../hooks/use-kept-digits.hook';
import type { StepDigitDialogsProps } from '../step-dialog.domain';
import { StepEstimateDialog } from './StepEstimateDialog.component';
import { StepLoopCountDialog } from './StepLoopCountDialog.component';

export function StepDigitDialogs({
  openEntry,
  name,
  isGroup,
  onChooseLength,
  onChooseLoops,
  onClose,
}: StepDigitDialogsProps) {
  const keepDigits = useKeptDigits(onClose);

  if (openEntry === null) {
    return null;
  }

  const keptDigits = keepDigits(openEntry);

  return openEntry === 'length' ? (
    <StepEstimateDialog
      {...keptDigits}
      stepTitle={name}
      onChoose={estimateSeconds => {
        onChooseLength(estimateSeconds);
        keptDigits.onClose();
      }}
    />
  ) : (
    <StepLoopCountDialog
      {...keptDigits}
      title={isGroup ? 'Group loops' : undefined}
      detail={name}
      onChoose={loopCount => {
        onChooseLoops(loopCount);
        keptDigits.onClose();
      }}
    />
  );
}
