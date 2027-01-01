import { defaultMusic } from '@run-my-day/core/run-music';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import X from 'lucide-react-native/icons/x';
import { View } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { useScreenHeaderActions } from '../../layout/hooks/use-screen-header-actions.hook';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { toMusicText } from '../../music-setting/music-setting.messages';
import { ItemRow } from '../../navigation/components/ItemRow.component';
import { PageListHeader } from '../../navigation/components/PageListHeader.component';
import { usePlaylists } from '../../playlist/hooks/use-playlists.hook';
import { toTrackCountText } from '../../playlist/playlist.messages';
import { SettingValueRow } from '../../layout/components/SettingValueRow.component';
import { useRoutineMusic } from '../hooks/use-routine-music.hook';
import type { RoutineMusicScreenProps, RoutinePlaylistProps } from '../routine.domain';
import { RoutineLoadMessage } from './RoutineLoadMessage.component';
import { RoutineMusicSound } from './RoutineMusicSound.component';

export function RoutineMusicScreen({ onBack, onOpenChoice }: RoutineMusicScreenProps) {
  const routineMusic = useRoutineMusic();
  const { name, music, settings, isLoaded, canEdit, changeMusic, changeSettings } = routineMusic;
  const { playlists } = usePlaylists();
  useScreenTitleNote({ text: name, place: 'above' });
  useScreenHeaderActions({
    start: <IconButton label="Back to the routine" icon={ArrowLeft} isInBar onPress={onBack} />,
    end: null,
  });

  if (!isLoaded) {
    return <RoutineLoadMessage />;
  }

  return (
    <>
      {music?.type === 'playlist' ? (
        <RoutinePlaylist
          id={music.playlistId}
          name={toMusicText(music, playlists)}
          playlist={playlists.find(({ id }) => id === music.playlistId)}
          canEdit={canEdit}
          onRemove={() => changeMusic(defaultMusic)}
        />
      ) : (
        <SettingValueRow
          label="Music"
          value={toMusicText(music, playlists)}
          arrow={ChevronRight}
          canEdit={canEdit}
          onPress={onOpenChoice}
        />
      )}
      <RoutineMusicSound settings={settings} canEdit={canEdit} onChange={changeSettings} />
    </>
  );
}

function RoutinePlaylist({ id, name, playlist, canEdit, onRemove }: RoutinePlaylistProps) {
  const text = playlist === undefined ? '' : toTrackCountText(playlist.entries);

  return (
    <>
      <PageListHeader label="Playlists" />
      <View role="list" aria-label="Playlists of this routine">
        <ItemRow
          pathname="/playlists/[id]"
          id={id}
          label={text === '' ? name : `${name}, ${text}`}
          name={name}
          text={text}
          style={null}
        >
          {canEdit && <IconButton label={`Remove ${name}`} icon={X} isInBar onPress={onRemove} />}
        </ItemRow>
      </View>
    </>
  );
}
