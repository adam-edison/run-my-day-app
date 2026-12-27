import { ItemRow } from '../../navigation/components/ItemRow.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { PlaylistRowProps } from '../playlist.domain';
import { toTrackCountText } from '../playlist.messages';

export function PlaylistRow({ playlist, isStriped, isHighlighted }: PlaylistRowProps) {
  const styles = useStyles();
  const { id, name, entries } = playlist;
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
    />
  );
}

const useStyles = themedStyles(colors => ({
  row: { paddingRight: 5 },
  stripedRow: { backgroundColor: colors.stripe },
}));
