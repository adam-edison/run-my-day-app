import { toPlaylistTrackTitle } from '@run-my-day/core/playlist';
import { Pressable, StyleSheet } from 'react-native';

import { RowListItem } from '../../layout/components/RowListItem.component';
import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { fontFamily, rowMinHeight } from '../../theme/theme.domain';
import type { NextTrackRowProps } from '../music-player.domain';

export function NextTrackRow({ next, onPlay }: NextTrackRowProps) {
  const { track } = next.queued;
  const title = toPlaylistTrackTitle(track);

  return (
    <RowListItem index={0} style={styles.row}>
      <Pressable role="button" aria-label={`Play ${title}`} style={styles.track} onPress={onPlay}>
        <ThemedText numberOfLines={1} style={styles.title}>
          {title}
        </ThemedText>
        {track.artist !== null && (
          <ThemedText variant="muted" numberOfLines={1} style={styles.artist}>
            {track.artist}
          </ThemedText>
        )}
      </Pressable>
    </RowListItem>
  );
}

const styles = StyleSheet.create({
  row: { height: rowMinHeight, paddingHorizontal: 0 },
  track: { flex: 1, justifyContent: 'center', paddingHorizontal: cardPadding },
  title: { fontFamily: fontFamily.semibold, lineHeight: 20 },
  artist: { fontSize: 13.5, lineHeight: 18 },
});
