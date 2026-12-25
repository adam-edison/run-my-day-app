import { useKeptDigits } from '../hooks/use-kept-digits.hook';
import type { StepListDialogsProps } from '../step.domain';
import { StepEstimateDialog } from './StepEstimateDialog.component';
import { StepLoopCountDialog } from './StepLoopCountDialog.component';
import { StepSettingsDialog } from './StepSettingsDialog.component';
import { StepTimeSpentDialog } from './StepTimeSpentDialog.component';

export function StepListDialogs({
  steps,
  stepActions,
  estimateStepKey,
  loopStepKey,
  loopGroupKey,
  settingsStepKey,
  doneStepKey,
  onClose,
}: StepListDialogsProps) {
  const keepDigits = useKeptDigits(onClose);
  const doneStep = steps.find(step => step.key === doneStepKey);
  const settingsStep = steps.find(step => step.key === settingsStepKey);
  const settingsStepIndex = steps.findIndex(step => step.key === settingsStepKey);

  return (
    <>
      {estimateStepKey !== null && (
        <StepEstimateDialog
          {...keepDigits(`length ${estimateStepKey}`)}
          onChoose={estimateSeconds => {
            stepActions.changeStepEstimate(estimateStepKey, estimateSeconds);
            keepDigits(`length ${estimateStepKey}`).onClose();
          }}
        />
      )}
      {loopStepKey !== null && (
        <StepLoopCountDialog
          {...keepDigits(`loops ${loopStepKey}`)}
          onChoose={loopCount => {
            stepActions.changeStepLoopCount(loopStepKey, loopCount);
            keepDigits(`loops ${loopStepKey}`).onClose();
          }}
        />
      )}
      {loopGroupKey !== null && (
        <StepLoopCountDialog
          {...keepDigits(`loops ${loopGroupKey}`)}
          title="Group loops"
          onChoose={loopCount => {
            stepActions.changeGroupLoopCount(loopGroupKey, loopCount);
            keepDigits(`loops ${loopGroupKey}`).onClose();
          }}
        />
      )}
      {settingsStep !== undefined && (
        <StepSettingsDialog
          name={settingsStep.title.trim() || `Step ${settingsStepIndex + 1}`}
          waitForDone={settingsStep.waitForDone}
          onChangeWaitForDone={waitForDone =>
            stepActions.changeStepWaitForDone(settingsStep.key, waitForDone)
          }
          onClose={onClose}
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
