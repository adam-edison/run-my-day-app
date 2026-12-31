import { defaultMusic } from '@run-my-day/core/run-music';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import X from 'lucide-react-native/icons/x';
import { View } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { useScreenHeaderActions } from '../../layout/hooks/use-screen-header-actions.hook';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { useMusicText } from '../../music-setting/hooks/use-music-text.hook';
import { ItemRow } from '../../navigation/components/ItemRow.component';
import { PageListHeader } from '../../navigation/components/PageListHeader.component';
import { usePlaylists } from '../../playlist/hooks/use-playlists.hook';
import { toTrackCountText } from '../../playlist/playlist.messages';
import { StepValueRow } from '../../task/components/StepValueRow.component';
import { useRoutineMusic } from '../hooks/use-routine-music.hook';
import type { RoutineMusicScreenProps, RoutinePlaylistProps } from '../routine.domain';
import { RoutineLoadMessage } from './RoutineLoadMessage.component';

export function RoutineMusicScreen({ onBack, onOpenChoice }: RoutineMusicScreenProps) {
  const { name, music, isLoaded, canEdit, changeMusic } = useRoutineMusic();
  const text = useMusicText(music);
  useScreenTitleNote({ text: name, place: 'above' });
  useScreenHeaderActions({
    start: <IconButton label="Back to the routine" icon={ArrowLeft} isInBar onPress={onBack} />,
    end: null,
  });

  if (!isLoaded) {
    return <RoutineLoadMessage />;
  }

  if (music?.type === 'playlist') {
    return (
      <RoutinePlaylist
        id={music.playlistId}
        name={text}
        canEdit={canEdit}
        onRemove={() => changeMusic(defaultMusic)}
      />
    );
  }

  return (
    <StepValueRow
      label="Music"
      value={text}
      arrow={ChevronRight}
      canEdit={canEdit}
      onPress={onOpenChoice}
    />
  );
}

function RoutinePlaylist({ id, name, canEdit, onRemove }: RoutinePlaylistProps) {
  const { playlists } = usePlaylists();
  const playlist = playlists.find(candidate => candidate.id === id);
  const text = playlist === undefined ? '' : toTrackCountText(playlist.entries);

  return (
    <>
      <PageListHeader label="Playlists" />
      <View role="list" aria-label="Playlists of this routine">
        <ItemRow
          pathname="/playlists/[id]"
          id={id}
          label={`${name}, ${text}`}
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
