import { toRoutineMusicChoices } from '@run-my-day/core/run-music';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import { useState } from 'react';

import { IconButton } from '../../form/components/IconButton.component';
import { useScreenHeaderActions } from '../../layout/hooks/use-screen-header-actions.hook';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { MusicChoiceList } from '../../music-setting/components/MusicChoiceList.component';
import { PlaylistLoadMessage } from '../../playlist/components/PlaylistLoadMessage.component';
import { usePlaylists } from '../../playlist/hooks/use-playlists.hook';
import { useRoutineMusic } from '../hooks/use-routine-music.hook';
import type { RoutineSettingsScreenProps } from '../routine.domain';
import { RoutineLoadMessage } from './RoutineLoadMessage.component';

export function RoutineMusicChoiceScreen({ onBack }: RoutineSettingsScreenProps) {
  const { music, isLoaded, canEdit, changeMusic } = useRoutineMusic();
  const { phase, playlists, refresh } = usePlaylists();
  const [search, setSearch] = useState('');
  useScreenTitleNote({ text: 'Music', place: 'above' });
  useScreenHeaderActions({
    start: <IconButton label="Back to the music" icon={ArrowLeft} isInBar onPress={onBack} />,
    end: null,
  });

  if (!isLoaded) {
    return <RoutineLoadMessage />;
  }

  if (phase === 'loading' || phase === 'loadFailed') {
    return <PlaylistLoadMessage phase={phase} onRetry={refresh} />;
  }

  return (
    <MusicChoiceList
      searchLabel="Search playlists"
      search={search}
      items={toRoutineMusicChoices({ music, playlists, search })}
      isDisabled={!canEdit}
      onSearch={setSearch}
      onChoose={chosen => {
        changeMusic(chosen);
        onBack();
      }}
    />
  );
}
