import type { TrackGroupItem } from '@run-my-day/core/library-screen';
import Play from 'lucide-react-native/icons/play';
import { StyleSheet } from 'react-native';

import { WordButton } from '../../form/components/WordButton.component';
import { PageLine } from '../../layout/components/PageLine.component';
import { useLibraryPlayer } from '../../music-player/hooks/use-library-player.hook';
import { PageList } from '../../navigation/components/PageList.component';
import { PageListHeader } from '../../navigation/components/PageListHeader.component';
import { pageListHeaderHeight } from '../../navigation/page-list.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { rowMinHeight } from '../../theme/theme.domain';
import { useTrackDialogs } from '../hooks/use-track-dialogs.hook';
import type { TrackGroupTracksProps } from '../track-group.domain';
import { toAlbumHeading, toGroupTracksText } from '../track-group.messages';
import { TrackDialogs } from './TrackDialogs.component';
import { TrackRow } from './TrackRow.component';

export function TrackGroupTracks({ title, group, items, trackDay }: TrackGroupTracksProps) {
  const dialogs = useTrackDialogs();
  const tracks = items.flatMap(item => (item.type === 'album' ? [] : [item.track]));
  const player = useLibraryPlayer(tracks);

  return (
    <>
      <PageLine>
        <ThemedText variant="muted" numberOfLines={1} style={styles.summary}>
          {toGroupTracksText(group)}
        </ThemedText>
        <WordButton
          text="Play all"
          icon={Play}
          isDisabled={player.isAppSpeaking}
          onPress={player.playAll}
        />
      </PageLine>
      <PageList
        label={title}
        itemHeight={toItemHeight}
        data={items}
        isSticky={isAlbum}
        keyExtractor={item => `${item.type} ${item.key}`}
        renderItem={item =>
          item.type === 'album' ? (
            <PageListHeader label={toAlbumHeading(item)} />
          ) : (
            <TrackRow
              track={item.track}
              index={item.index}
              queryText=""
              player={player}
              onOpen={dialogs.openTrack}
              onPickPlaylist={dialogs.pickPlaylist}
            />
          )
        }
      />
      <TrackDialogs dialogs={dialogs} day={trackDay} />
    </>
  );
}

function toItemHeight(item: TrackGroupItem): number {
  return isAlbum(item) ? pageListHeaderHeight : rowMinHeight;
}

function isAlbum(item: TrackGroupItem): boolean {
  return item.type === 'album';
}

const styles = StyleSheet.create({
  summary: { flex: 1, minWidth: 0, fontSize: 13.5 },
});
