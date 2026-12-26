import { isLockedStatus } from '@run-my-day/core/task';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';

import { IconButton } from '../../form/components/IconButton.component';
import { useScreenHeaderActions } from '../../layout/hooks/use-screen-header-actions.hook';
import { useScreenTitle } from '../../layout/hooks/use-screen-title.hook';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { useSaveProblemToast } from '../hooks/use-save-problem-toast.hook';
import { useOpenTask } from '../task-editor.context';
import type { StepEditorScreenProps } from '../task.domain';
import { toTaskSaveProblem } from '../task.messages';
import { StepEditor } from './StepEditor.component';
import { TaskLoadMessage } from './TaskLoadMessage.component';

export function StepEditorScreen({ itemKey, onBack }: StepEditorScreenProps) {
  const { editor } = useOpenTask();
  const { state, stepActions } = editor;
  const step = state.steps.find(({ key }) => key === itemKey);
  const group = state.groups.find(({ key }) => key === itemKey);
  const name = step?.title ?? group?.name;
  const nameError = name?.trim() === '' ? state.stepsError : null;
  const problem = toTaskSaveProblem(state, nameError !== null);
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
      step={step}
      group={group}
      stepActions={stepActions}
      nameError={nameError}
      isTaskOpen={state.phase === 'ready' && !isLockedStatus(state.status)}
      onBack={onBack}
    />
  );
}
