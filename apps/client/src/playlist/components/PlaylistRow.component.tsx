import { StyleSheet } from 'react-native';

import { ItemRow } from '../../navigation/components/ItemRow.component';
import type { PlaylistRowProps } from '../playlist.domain';
import { toTrackCountText } from '../playlist.messages';

export function PlaylistRow({ playlist, isStriped, isHighlighted }: PlaylistRowProps) {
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
      isStriped={isStriped}
      style={styles.row}
    />
  );
}

const styles = StyleSheet.create({
  row: { paddingRight: 5 },
});
