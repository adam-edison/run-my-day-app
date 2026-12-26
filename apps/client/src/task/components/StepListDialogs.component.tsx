import { useKeptDigits } from '../hooks/use-kept-digits.hook';
import type { StepListDialogsProps } from '../step.domain';
import { StepEstimateDialog } from './StepEstimateDialog.component';
import { StepLoopCountDialog } from './StepLoopCountDialog.component';
import { StepTimeSpentDialog } from './StepTimeSpentDialog.component';

export function StepListDialogs({
  steps,
  groups,
  stepActions,
  estimateStepKey,
  loopsKey,
  doneStepKey,
  onClose,
}: StepListDialogsProps) {
  const keepDigits = useKeptDigits(onClose);
  const doneStep = steps.find(step => step.key === doneStepKey);
  const loopedGroup = groups.find(group => group.key === loopsKey);
  const isGroupLoops = loopedGroup !== undefined;
  const loopedName = loopedGroup?.name ?? toStepTitle(steps, loopsKey);

  return (
    <>
      {estimateStepKey !== null && (
        <StepEstimateDialog
          {...keepDigits(`length ${estimateStepKey}`)}
          stepTitle={toStepTitle(steps, estimateStepKey)}
          onChoose={estimateSeconds => {
            stepActions.changeStepEstimate(estimateStepKey, estimateSeconds);
            keepDigits(`length ${estimateStepKey}`).onClose();
          }}
        />
      )}
      {loopsKey !== null && (
        <StepLoopCountDialog
          {...keepDigits(`loops ${loopsKey}`)}
          title={isGroupLoops ? 'Group loops' : undefined}
          detail={loopedName}
          onChoose={loopCount => {
            const change = isGroupLoops
              ? stepActions.changeGroupLoopCount
              : stepActions.changeStepLoopCount;
            change(loopsKey, loopCount);
            keepDigits(`loops ${loopsKey}`).onClose();
          }}
        />
      )}
      {doneStep !== undefined && (
        <StepTimeSpentDialog
          {...keepDigits(`time ${doneStep.key}`)}
          stepTitle={doneStep.title}
          estimateSeconds={doneStep.estimateSeconds}
          onChoose={timeSpentSeconds => {
            stepActions.markStepDone(doneStep.key, timeSpentSeconds);
            keepDigits(`time ${doneStep.key}`).onClose();
          }}
        />
      )}
    </>
  );
}

function toStepTitle(steps: StepListDialogsProps['steps'], key: string | null): string {
  return steps.find(step => step.key === key)?.title ?? '';
}
