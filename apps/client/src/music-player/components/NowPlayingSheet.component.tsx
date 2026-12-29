import { toPlaylistTrackTitle } from '@run-my-day/core/playlist';
import { StyleSheet, View } from 'react-native';

import { Sheet } from '../../layout/components/Sheet.component';
import { cardPadding } from '../../layout/layout.domain';
import { PageListHeader } from '../../navigation/components/PageListHeader.component';
import { toTrackDetailText } from '../../playlist/playlist.messages';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import type { NowPlayingSheetProps } from '../music-player.domain';
import { MusicButtons } from './MusicButtons.component';
import { NextTrackRow } from './NextTrackRow.component';
import { PlayingTrackDetails } from './PlayingTrackDetails.component';

export function NowPlayingSheet({ current, state, send, isOpen, onClose }: NowPlayingSheetProps) {
  const { isPlaying, nextTracks } = state;

  return (
    <Sheet title="Now playing" isOpen={isOpen} onClose={onClose}>
      <View style={styles.playing}>
        <View style={styles.names}>
          <ThemedText numberOfLines={1} style={styles.title}>
            {toPlaylistTrackTitle(current.track)}
          </ThemedText>
          <ThemedText variant="muted" numberOfLines={1} style={styles.detail}>
            {toTrackDetailText(current.track)}
          </ThemedText>
        </View>
        <MusicButtons isPlaying={isPlaying} isInSheet send={send} />
      </View>
      <PlayingTrackDetails file={current.file} />
      {nextTracks.length > 0 && (
        <>
          <PageListHeader label="Next" />
          <View role="list" aria-label="Next tracks">
            {nextTracks.map(next => (
              <NextTrackRow
                key={next.index}
                next={next}
                onPlay={() => send({ type: 'trackChosen', index: next.index })}
              />
            ))}
          </View>
        </>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  playing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: cardPadding,
    paddingBottom: 10,
  },
  names: { flex: 1, minWidth: 0 },
  title: { fontFamily: fontFamily.semibold, fontSize: fontSize.cardTitle, lineHeight: 22 },
  detail: { fontSize: fontSize.label, lineHeight: 17 },
});
