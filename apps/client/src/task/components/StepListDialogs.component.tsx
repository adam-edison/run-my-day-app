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
  const doneStep = steps.find(step => step.key === doneStepKey);
  const settingsStep = steps.find(step => step.key === settingsStepKey);
  const settingsStepIndex = steps.findIndex(step => step.key === settingsStepKey);

  return (
    <>
      {estimateStepKey !== null && (
        <StepEstimateDialog
          onChoose={estimateSeconds => {
            stepActions.changeStepEstimate(estimateStepKey, estimateSeconds);
            onClose();
          }}
          onClose={onClose}
        />
      )}
      {loopStepKey !== null && (
        <StepLoopCountDialog
          onChoose={loopCount => {
            stepActions.changeStepLoopCount(loopStepKey, loopCount);
            onClose();
          }}
          onClose={onClose}
        />
      )}
      {loopGroupKey !== null && (
        <StepLoopCountDialog
          title="Group loops"
          onChoose={loopCount => {
            stepActions.changeGroupLoopCount(loopGroupKey, loopCount);
            onClose();
          }}
          onClose={onClose}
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
          stepTitle={doneStep.title}
          estimateSeconds={doneStep.estimateSeconds}
          onChoose={timeSpentSeconds => {
            stepActions.markStepDone(doneStep.key, timeSpentSeconds);
            onClose();
          }}
          onClose={onClose}
        />
      )}
    </>
  );
}
