import {
  toBlockEndText,
  toBlockStartText,
  toBlockWarningText,
} from '@run-my-day/core/announcement';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';

import { AnnouncementSwitch } from '../../announcement/components/AnnouncementSwitch.component';
import { IconButton } from '../../form/components/IconButton.component';
import { useSaveProblemToast } from '../../layout/hooks/use-save-problem-toast.hook';
import { useScreenHeaderActions } from '../../layout/hooks/use-screen-header-actions.hook';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import type { BlockAnnouncementsScreenProps } from '../block.domain';
import { useOpenBlock } from '../block-editor.context';
import { toBlockEditorError, toBlockSaveProblem, toOverbookedExample } from '../block.messages';
import { BlockEditorMessage } from './BlockEditorMessage.component';
import { WarningLengthRow } from './WarningLengthRow.component';

export function BlockAnnouncementsScreen({ onBack }: BlockAnnouncementsScreenProps) {
  const { state, changeSettings, retryLoad } = useOpenBlock();
  const { phase, name, isArchived, saveStatus, warningSeconds } = state;
  useScreenTitleNote({ text: name, place: 'above' });
  useScreenHeaderActions({
    start: <IconButton label="Back to the block" icon={ArrowLeft} isInBar onPress={onBack} />,
    end: null,
  });
  const isLoaded = phase !== 'loading' && phase !== 'loadFailed';
  const problem = isLoaded ? toBlockSaveProblem(state) : null;
  useSaveProblemToast(problem, saveStatus === 'saving');

  if (!isLoaded) {
    const error = toBlockEditorError(state.problem, null);
    const hasFailed = phase === 'loadFailed';
    return <BlockEditorMessage hasFailed={hasFailed} error={error} onRetry={retryLoad} />;
  }

  const isDisabled = phase !== 'ready' || isArchived;

  return (
    <>
      <AnnouncementSwitch
        label="When it starts"
        words={toBlockStartText(name)}
        isOn={state.announcesStart}
        isDisabled={isDisabled}
        onChange={announcesStart => changeSettings({ announcesStart })}
      />
      <AnnouncementSwitch
        label="When it has too much work"
        words={toOverbookedExample(name)}
        isOn={state.announcesOverbooked}
        isDisabled={isDisabled}
        onChange={announcesOverbooked => changeSettings({ announcesOverbooked })}
      />
      <AnnouncementSwitch
        label="Before it ends"
        words={toBlockWarningText(name, warningSeconds)}
        isOn={state.announcesWarning}
        isDisabled={isDisabled}
        onChange={announcesWarning => changeSettings({ announcesWarning })}
      />
      {state.announcesWarning && (
        <WarningLengthRow
          warningSeconds={warningSeconds}
          canEdit={!isDisabled}
          onChange={seconds => changeSettings({ warningSeconds: seconds })}
        />
      )}
      <AnnouncementSwitch
        label="When it ends"
        words={toBlockEndText(name)}
        isOn={state.announcesEnd}
        isDisabled={isDisabled}
        onChange={announcesEnd => changeSettings({ announcesEnd })}
      />
    </>
  );
}
