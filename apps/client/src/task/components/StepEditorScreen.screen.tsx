import { isLockedStatus } from '@run-my-day/core/task';
import type { StepDraft, TaskEditorState } from '@run-my-day/core/task-editor';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';

import { IconButton } from '../../form/components/IconButton.component';
import { useSaveProblemToast } from '../../layout/hooks/use-save-problem-toast.hook';
import { useScreenHeaderActions } from '../../layout/hooks/use-screen-header-actions.hook';
import { useScreenTitle } from '../../layout/hooks/use-screen-title.hook';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { useOpenTask } from '../task-editor.context';
import type { StepEditorScreenProps, StepStatusAccess } from '../task.domain';
import { toStepPageProblem } from '../task.messages';
import { StepEditor } from './StepEditor.component';
import { TaskLoadMessage } from './TaskLoadMessage.component';

export function StepEditorScreen({ itemKey, onOpenSounds, onBack }: StepEditorScreenProps) {
  const { id, editor } = useOpenTask();
  const { state, stepActions } = editor;
  const step = state.steps.find(({ key }) => key === itemKey);
  const group = state.groups.find(({ key }) => key === itemKey);
  const name = step?.title ?? group?.name;
  const nameError = name?.trim() === '' ? state.stepsError : null;
  const problem = toStepPageProblem(state, nameError !== null);
  const isTaskOpen = state.phase === 'ready' && !isLockedStatus(state.status);
  useScreenTitle(group === undefined ? 'Step' : 'Step group');
  useScreenTitleNote({ text: state.title, place: 'above' });
  useScreenHeaderActions({
    start: <IconButton label="Back to the task" icon={ArrowLeft} isInBar onPress={onBack} />,
    end: null,
  });
  useSaveProblemToast(problem, state.saveStatus === 'saving');

  if (state.phase === 'loading' || state.phase === 'loadFailed') {
    return <TaskLoadMessage state={state} onRetry={editor.retryLoad} />;
  }

  return (
    <StepEditor
      taskId={id}
      step={step}
      group={group}
      stepActions={stepActions}
      nameError={nameError}
      isTaskOpen={isTaskOpen}
      saveStatus={state.saveStatus}
      statusAccess={toStepStatusAccess(state, step)}
      onOpenSounds={onOpenSounds}
      onBack={onBack}
    />
  );
}

function toStepStatusAccess(
  { phase, status, saveStatus, isSavingProgress }: TaskEditorState,
  step: StepDraft | undefined
): StepStatusAccess {
  const isDoneStepOfDoneTask = status === 'done' && step?.status === 'done';

  if (phase !== 'ready' || (isLockedStatus(status) && !isDoneStepOfDoneTask)) {
    return 'locked';
  }

  return saveStatus === 'saved' && !isSavingProgress ? 'open' : 'waiting';
}
