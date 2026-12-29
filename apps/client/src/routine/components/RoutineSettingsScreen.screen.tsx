import { toRoutineCompleteText, toRoutineStartText } from '@run-my-day/core/announcement';
import { isAnnouncementOn } from '@run-my-day/core/task';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';

import { IconButton } from '../../form/components/IconButton.component';
import { SettingSwitch } from '../../form/components/SettingSwitch.component';
import { SectionHeader } from '../../layout/components/SectionHeader.component';
import { useSaveProblemToast } from '../../layout/hooks/use-save-problem-toast.hook';
import { useScreenHeaderActions } from '../../layout/hooks/use-screen-header-actions.hook';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { useOpenRoutine } from '../routine-editor.context';
import type { RoutineSettingsScreenProps } from '../routine.domain';
import { toRoutineSaveProblem } from '../routine.messages';
import { RoutineLoadMessage } from './RoutineLoadMessage.component';

export function RoutineSettingsScreen({ onBack }: RoutineSettingsScreenProps) {
  const { state, changeAnnouncements } = useOpenRoutine();
  const { phase, name, isArchived, saveStatus } = state;
  useScreenTitleNote({ text: name, place: 'above' });
  useScreenHeaderActions({
    start: <IconButton label="Back to the routine" icon={ArrowLeft} isInBar onPress={onBack} />,
    end: null,
  });
  const isLoaded = phase !== 'loading' && phase !== 'loadFailed';
  const problem = isLoaded ? toRoutineSaveProblem(state) : null;
  useSaveProblemToast(problem, saveStatus === 'saving');

  if (!isLoaded) {
    return <RoutineLoadMessage />;
  }

  const isDisabled = phase !== 'ready' || isArchived;

  return (
    <>
      <SectionHeader title="Say" />
      <SettingSwitch
        label="When it starts"
        note={`"${toRoutineStartText(name)}"`}
        isOn={isAnnouncementOn(state.announcesStart)}
        isDisabled={isDisabled}
        onChange={announcesStart => changeAnnouncements({ announcesStart })}
      />
      <SettingSwitch
        label="When it ends"
        note={`"${toRoutineCompleteText(name)}"`}
        isOn={isAnnouncementOn(state.announcesEnd)}
        isDisabled={isDisabled}
        onChange={announcesEnd => changeAnnouncements({ announcesEnd })}
      />
    </>
  );
}
