import { PageList } from '../../navigation/components/PageList.component';
import { useLibraryScreen } from '../hooks/use-library-screen.hook';
import { LibraryFooter } from './LibraryFooter.component';
import { LibraryHeader } from './LibraryHeader.component';
import { TRACK_ROW_HEIGHT, TrackRow } from './TrackRow.component';

export function LibraryScreen() {
  const { view, page, foundCount, countText, toolsProps, retry, choosePage } = useLibraryScreen();

  return (
    <PageList
      label="Tracks"
      itemHeight={TRACK_ROW_HEIGHT}
      data={view === 'tracks' ? page.tracks : []}
      scrollResetKey={page.pageNumber}
      keyExtractor={track => `${track.folderId}/${track.path}`}
      renderItem={track => <TrackRow track={track} />}
      header={<LibraryHeader view={view} countText={countText} toolsProps={toolsProps} />}
      footer={
        <LibraryFooter
          view={view}
          page={page}
          foundCount={foundCount}
          onChoosePage={choosePage}
          onRetry={retry}
        />
      }
    />
  );
}
