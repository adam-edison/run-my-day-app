import { isLockedStatus } from '@run-my-day/core/task';

import { PageMessage } from '../../layout/components/PageMessage.component';
import { useOwnSounds } from '../../own-sound/hooks/use-own-sounds.hook';
import { useStepPage } from '../hooks/use-step-page.hook';
import type { StepSoundsScreenProps } from '../step-sounds.domain';
import { useOpenTask } from '../task-editor.context';
import { STEP_NOT_FOUND } from '../task.messages';
import { StepSounds } from './StepSounds.component';
import { TaskLoadMessage } from './TaskLoadMessage.component';

export function StepSoundsScreen({ stepKey, onBack }: StepSoundsScreenProps) {
  const { editor } = useOpenTask();
  const { state, stepActions } = editor;
  const ownSounds = useOwnSounds();
  const step = state.steps.find(({ key }) => key === stepKey);
  useStepPage({ state, textAbove: step?.title ?? '', backLabel: 'Back to the step', onBack });

  if (state.phase === 'loading' || state.phase === 'loadFailed') {
    return <TaskLoadMessage state={state} onRetry={editor.retryLoad} />;
  }

  if (step === undefined) {
    return <PageMessage kind="empty" message={STEP_NOT_FOUND} />;
  }

  if (ownSounds === null) {
    return <PageMessage kind="loading" message="Loading your sounds…" />;
  }

  const canEdit =
    state.phase === 'ready' && !isLockedStatus(state.status) && step.status !== 'done';
  return (
    <StepSounds step={step} ownSounds={ownSounds} stepActions={stepActions} canEdit={canEdit} />
  );
}
