import Play from 'lucide-react-native/icons/play';
import { StyleSheet } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { usePlaylistPlayer } from '../../music-player/hooks/use-playlist-player.hook';
import { ItemRow } from '../../navigation/components/ItemRow.component';
import type { PlaylistRowProps } from '../playlist.domain';
import { toTrackCountText } from '../playlist.messages';

export function PlaylistRow({ playlist, isStriped, isHighlighted }: PlaylistRowProps) {
  const { id, name, order, entries } = playlist;
  const places = entries.map(({ id: key, track }) => ({ key, track }));
  const player = usePlaylistPlayer({ id, order, places });
  const text = toTrackCountText(entries);

  return (
    <ItemRow
      pathname="/playlists/[id]"
      id={id}
      label={`${name}, ${text}`}
      name={name}
      text={text}
      isHighlighted={isHighlighted}
      isStriped={isStriped}
      style={styles.row}
    >
      <IconButton
        label={`Play ${name}`}
        icon={Play}
        isInBar
        disabled={player.isAppSpeaking}
        onPress={player.playAll}
      />
    </ItemRow>
  );
}

const styles = StyleSheet.create({
  row: { paddingRight: 2 },
});
