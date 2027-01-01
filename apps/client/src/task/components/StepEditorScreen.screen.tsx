import { isLockedStatus } from '@run-my-day/core/task';
import type { StepDraft, TaskEditorState } from '@run-my-day/core/task-editor';

import { useScreenTitle } from '../../layout/hooks/use-screen-title.hook';
import { useStepPage } from '../hooks/use-step-page.hook';
import { useOpenTask } from '../task-editor.context';
import type { StepEditorScreenProps } from '../step-page.domain';
import type { StepStatusAccess } from '../task.domain';
import { StepEditor } from './StepEditor.component';
import { TaskLoadMessage } from './TaskLoadMessage.component';

export function StepEditorScreen({
  itemKey,
  onBack,
  onOpenMusic,
  onOpenSounds,
  onOpenTask,
}: StepEditorScreenProps) {
  const { id, editor } = useOpenTask();
  const { state, stepActions } = editor;
  const step = state.steps.find(({ key }) => key === itemKey);
  const group = state.groups.find(({ key }) => key === itemKey);
  const name = step?.title ?? group?.name;
  const nameError = name?.trim() === '' ? state.stepsError : null;
  const isTaskOpen = state.phase === 'ready' && !isLockedStatus(state.status);
  useScreenTitle(group === undefined ? 'Step' : 'Step group');
  useStepPage({
    state,
    textAbove: state.title,
    backLabel: 'Back to the task',
    isErrorShown: nameError !== null,
    onBack,
  });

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
      onOpenMusic={onOpenMusic}
      onOpenTask={onOpenTask}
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
