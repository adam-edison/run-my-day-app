import { toTrackQueryText } from '@run-my-day/core/library-screen';

import { TextButton } from '../../form/components/TextButton.component';
import { QueryLine } from '../../list-query/components/QueryLine.component';
import { PageList } from '../../navigation/components/PageList.component';
import { rowMinHeight } from '../../theme/theme.domain';
import { useTrackDialogs } from '../hooks/use-track-dialogs.hook';
import type { LibraryTrackListProps } from '../music-library.domain';
import { LibraryMessage } from './LibraryMessage.component';
import { TrackDialogs } from './TrackDialogs.component';
import { TrackPager } from './TrackPager.component';
import { TrackRow } from './TrackRow.component';

export function LibraryTrackList({ library, counts, onClear }: LibraryTrackListProps) {
  const { view, page, scrollResetKey, foundCount, queryProperties, trackDay, player } = library;
  const dialogs = useTrackDialogs();

  return (
    <>
      {counts.conditionCount + counts.sortCount > 0 && (
        <QueryLine {...counts}>
          <TextButton title="Clear" onPress={onClear} />
        </QueryLine>
      )}
      {view === 'tracks' ? (
        <PageList
          label="Tracks"
          itemHeight={rowMinHeight}
          data={page.tracks}
          scrollResetKey={scrollResetKey}
          keyExtractor={track => `${track.folderId}/${track.path}`}
          renderItem={(track, index) => (
            <TrackRow
              track={track}
              index={index}
              queryText={toTrackQueryText(track, queryProperties, trackDay)}
              player={player}
              onOpen={dialogs.openTrack}
              onPickPlaylist={dialogs.pickPlaylist}
            />
          )}
          footer={
            <TrackPager page={page} foundCount={foundCount} onChoosePage={library.choosePage} />
          }
        />
      ) : (
        <LibraryMessage view="noMatch" onRetry={library.retry} />
      )}
      <TrackDialogs dialogs={dialogs} day={trackDay} />
    </>
  );
}
