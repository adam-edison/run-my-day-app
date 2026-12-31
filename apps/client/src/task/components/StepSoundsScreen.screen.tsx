import { isLockedStatus } from '@run-my-day/core/task';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';

import { IconButton } from '../../form/components/IconButton.component';
import { PageMessage } from '../../layout/components/PageMessage.component';
import { useSaveProblemToast } from '../../layout/hooks/use-save-problem-toast.hook';
import { useScreenHeaderActions } from '../../layout/hooks/use-screen-header-actions.hook';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { useOwnSounds } from '../../own-sound/hooks/use-own-sounds.hook';
import type { StepSoundsScreenProps } from '../step-sounds.domain';
import { useOpenTask } from '../task-editor.context';
import { STEP_NOT_FOUND, toStepPageProblem } from '../task.messages';
import { StepSounds } from './StepSounds.component';
import { TaskLoadMessage } from './TaskLoadMessage.component';

export function StepSoundsScreen({ stepKey, onBack }: StepSoundsScreenProps) {
  const { editor } = useOpenTask();
  const { state, stepActions } = editor;
  const ownSounds = useOwnSounds();
  const step = state.steps.find(({ key }) => key === stepKey);
  const problem = toStepPageProblem(state, false);
  useScreenTitleNote({ text: step?.title ?? '', place: 'above' });
  useScreenHeaderActions({
    start: <IconButton label="Back to the step" icon={ArrowLeft} isInBar onPress={onBack} />,
    end: null,
  });
  useSaveProblemToast(problem, state.saveStatus === 'saving');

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
