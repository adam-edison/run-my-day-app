import { toStepMusicChoices } from '@run-my-day/core/run-music';
import { isLockedStatus } from '@run-my-day/core/task';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';

import { IconButton } from '../../form/components/IconButton.component';
import { PageMessage } from '../../layout/components/PageMessage.component';
import { useSaveProblemToast } from '../../layout/hooks/use-save-problem-toast.hook';
import { useScreenHeaderActions } from '../../layout/hooks/use-screen-header-actions.hook';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { MusicChoiceList } from '../../music-setting/components/MusicChoiceList.component';
import { usePlaylists } from '../../playlist/hooks/use-playlists.hook';
import { useTrackSearch } from '../../playlist/hooks/use-track-search.hook';
import { useOpenTask } from '../task-editor.context';
import type { StepMusicChoiceScreenProps } from '../step-page.domain';
import { toStepPageProblem } from '../task.messages';
import { TaskLoadMessage } from './TaskLoadMessage.component';

export function StepMusicChoiceScreen({ itemKey, onBack }: StepMusicChoiceScreenProps) {
  const { editor } = useOpenTask();
  const { state, stepActions } = editor;
  const playlistList = usePlaylists();
  const trackSearch = useTrackSearch();
  const { search, foundTracks } = trackSearch;
  useScreenTitleNote({ text: 'Music', place: 'above' });
  useScreenHeaderActions({
    start: <IconButton label="Back to the step" icon={ArrowLeft} isInBar onPress={onBack} />,
    end: null,
  });
  const problem = toStepPageProblem(state, false);
  useSaveProblemToast(problem, state.saveStatus === 'saving');

  if (state.phase === 'loading' || state.phase === 'loadFailed') {
    return <TaskLoadMessage state={state} onRetry={editor.retryLoad} />;
  }

  const step = state.steps.find(({ key }) => key === itemKey);

  if (step === undefined) {
    return <PageMessage kind="empty" message="This step is no longer in the task." />;
  }

  const phases = [playlistList.phase, trackSearch.phase];

  if (phases.includes('loadFailed')) {
    return (
      <PageMessage
        kind="failed"
        message="Your music could not be loaded."
        onRetry={() => {
          playlistList.refresh();
          trackSearch.retry();
        }}
      />
    );
  }

  if (phases.includes('loading')) {
    return <PageMessage kind="loading" message="Loading your music…" />;
  }

  const { playlists } = playlistList;
  const isTaskOpen = state.phase === 'ready' && !isLockedStatus(state.status);

  return (
    <MusicChoiceList
      searchLabel="Search playlists and tracks"
      search={search}
      items={toStepMusicChoices({ music: step.music, playlists, foundTracks, search })}
      isDisabled={!isTaskOpen || step.status === 'done'}
      onSearch={trackSearch.changeSearch}
      onChoose={music => {
        stepActions.changeStepMusic(itemKey, music);
        onBack();
      }}
    />
  );
}
