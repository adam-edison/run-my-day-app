import { toResumingText } from '@run-my-day/core/announcement';
import { isAnnouncementOn, isLockedStatus } from '@run-my-day/core/task';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';

import { IconButton } from '../../form/components/IconButton.component';
import { SettingSwitch } from '../../form/components/SettingSwitch.component';
import { useSaveProblemToast } from '../../layout/hooks/use-save-problem-toast.hook';
import { useScreenHeaderActions } from '../../layout/hooks/use-screen-header-actions.hook';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { useOpenTask } from '../task-editor.context';
import type { TaskSettingsScreenProps } from '../task.domain';
import { toStepPageProblem } from '../task.messages';
import { TaskLoadMessage } from './TaskLoadMessage.component';

export function TaskSettingsScreen({ onBack }: TaskSettingsScreenProps) {
  const { editor } = useOpenTask();
  const { state } = editor;
  const { phase, title, status, announcesResuming, extraCompletions, saveStatus } = state;
  useScreenTitleNote({ text: title, place: 'above' });
  useScreenHeaderActions({
    start: <IconButton label="Back to the task" icon={ArrowLeft} isInBar onPress={onBack} />,
    end: null,
  });
  const isLoaded = phase !== 'loading' && phase !== 'loadFailed';
  const problem = isLoaded ? toStepPageProblem(state, false) : null;
  useSaveProblemToast(problem, saveStatus === 'saving');

  if (!isLoaded) {
    return <TaskLoadMessage state={state} onRetry={editor.retryLoad} />;
  }

  const isDisabled = phase !== 'ready' || isLockedStatus(status);

  return (
    <>
      <SettingSwitch
        label="Extra completions"
        note="Do this task in every run. Extra completions do not move the due date."
        isOn={extraCompletions === true}
        isDisabled={isDisabled}
        onChange={editor.changeExtraCompletions}
      />
      <SettingSwitch
        label="Announce this task when it resumes"
        note={`"${toResumingText(title)}"`}
        isOn={isAnnouncementOn(announcesResuming)}
        isDisabled={isDisabled}
        onChange={editor.changeAnnouncesResuming}
      />
    </>
  );
}
