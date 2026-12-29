import Play from 'lucide-react-native/icons/play';

import { IconButton } from '../../form/components/IconButton.component';
import { usePlaylistPlayer } from '../../music-player/hooks/use-playlist-player.hook';
import { ItemRow } from '../../navigation/components/ItemRow.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { PlaylistRowProps } from '../playlist.domain';
import { toTrackCountText } from '../playlist.messages';

export function PlaylistRow({ playlist, isStriped, isHighlighted }: PlaylistRowProps) {
  const styles = useStyles();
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
      style={[styles.row, isStriped && styles.stripedRow]}
    >
      <IconButton label={`Play ${name}`} icon={Play} isInBar onPress={player.playAll} />
    </ItemRow>
  );
}

const useStyles = themedStyles(colors => ({
  row: { paddingRight: 2 },
  stripedRow: { backgroundColor: colors.stripe },
}));
