import { type LibraryTrack, toTrackQueryText } from '@run-my-day/core/library-screen';
import { useRef, useState } from 'react';

import { TextButton } from '../../form/components/TextButton.component';
import type { ViewElement } from '../../layout/layout.domain';
import { QueryLine } from '../../list-query/components/QueryLine.component';
import { QuerySheets } from '../../list-query/components/QuerySheets.component';
import type { QuerySheet } from '../../list-query/list-query.domain';
import { PageList } from '../../navigation/components/PageList.component';
import { PlaylistPickerSheet } from '../../playlist/components/PlaylistPickerSheet.component';
import { useNotice } from '../../layout/hooks/use-notice.hook';
import { useNoticeToast } from '../../layout/hooks/use-notice-toast.hook';
import { toAddedNotice } from '../../playlist/playlist.messages';
import { rowMinHeight } from '../../theme/theme.domain';
import { useLibraryScreen } from '../hooks/use-library-screen.hook';
import { LibraryLine } from './LibraryLine.component';
import { LibraryMessage } from './LibraryMessage.component';
import { TrackDetailsDialog } from './TrackDetailsDialog.component';
import { TrackPager } from './TrackPager.component';
import { TrackRow } from './TrackRow.component';

export function LibraryScreen() {
  const library = useLibraryScreen();
  const { view, page, scrollResetKey, foundCount, trackCount, query, retry, choosePage } = library;
  const [openSheet, setOpenSheet] = useState<QuerySheet | null>(null);
  const { queryProperties, trackDay } = library;
  const [openedTrack, setOpenedTrack] = useState<LibraryTrack | null>(null);
  const [pickedTrack, setPickedTrack] = useState<LibraryTrack | null>(null);
  const notice = useNotice();
  useNoticeToast(notice);
  const menuButtonRef = useRef<ViewElement>(null);

  if (view === 'loading' || view === 'loadFailed' || view === 'empty') {
    return <LibraryMessage view={view} onRetry={retry} />;
  }

  const { search, conditionCount, filterBuilderProps, sortListProps, onSearch, onClear } = query;
  const sortCount = sortListProps.sorts.length;
  const counts = { conditionCount, sortCount, onOpenSheet: setOpenSheet };

  return (
    <>
      <LibraryLine
        {...counts}
        buttonRef={menuButtonRef}
        foundCount={foundCount}
        trackCount={trackCount}
        search={search}
        onSearch={onSearch}
      />
      {conditionCount + sortCount > 0 && (
        <QueryLine {...counts}>
          <TextButton
            title="Clear"
            onPress={() => {
              onClear();
              menuButtonRef.current?.focus();
            }}
          />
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
              onOpen={setOpenedTrack}
              onPickPlaylist={setPickedTrack}
            />
          )}
          footer={<TrackPager page={page} foundCount={foundCount} onChoosePage={choosePage} />}
        />
      ) : (
        <LibraryMessage view={view} onRetry={retry} />
      )}
      <QuerySheets
        openSheet={openSheet}
        filterBuilderProps={filterBuilderProps}
        sortListProps={sortListProps}
        onClose={() => setOpenSheet(null)}
      />
      <TrackDetailsDialog track={openedTrack} day={trackDay} onClose={() => setOpenedTrack(null)} />
      <PlaylistPickerSheet
        track={pickedTrack}
        onAdded={({ name }) => {
          const message = toAddedNotice(name);
          setPickedTrack(null);
          notice.show(message);
        }}
        onClose={() => setPickedTrack(null)}
      />
    </>
  );
}
