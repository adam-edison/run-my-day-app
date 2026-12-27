import Plus from 'lucide-react-native/icons/plus';
import { StyleSheet, View } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { PageLineTitle } from '../../layout/components/PageLineTitle.component';
import { PageSearchLine } from '../../layout/components/PageSearchLine.component';
import { hiddenHeading } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import type { PlaylistsLineProps } from '../playlist.domain';
import { toFoundPlaylistsText, toPlaylistCountText } from '../playlist.messages';
import { PlaylistsMenu } from './PlaylistsMenu.component';

export function PlaylistsLine({
  foundCount,
  playlistCount,
  search,
  onSearch,
  onAdd,
}: PlaylistsLineProps) {
  return (
    <>
      <PageSearchLine
        label="Search playlists"
        search={search}
        trailing={
          <>
            <IconButton label="New playlist" icon={Plus} isInBar onPress={onAdd} />
            <PlaylistsMenu />
          </>
        }
        onSearch={onSearch}
      >
        <View
          role="heading"
          aria-level={2}
          aria-label={toPlaylistCountText(playlistCount)}
          style={styles.heading}
        >
          <PageLineTitle name="Playlists" count={playlistCount} />
        </View>
      </PageSearchLine>
      <ThemedText aria-live="polite" style={hiddenHeading}>
        {search === '' ? '' : toFoundPlaylistsText(foundCount, playlistCount)}
      </ThemedText>
    </>
  );
}

const styles = StyleSheet.create({
  heading: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 6 },
});
