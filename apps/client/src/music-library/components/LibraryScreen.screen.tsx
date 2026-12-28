import { useRef, useState } from 'react';

import type { ViewElement } from '../../layout/layout.domain';
import { QuerySheets } from '../../list-query/components/QuerySheets.component';
import type { QuerySheet } from '../../list-query/list-query.domain';
import { useLibraryScreen } from '../hooks/use-library-screen.hook';
import { LibraryLine } from './LibraryLine.component';
import { LibraryMessage } from './LibraryMessage.component';
import { LibraryTrackList } from './LibraryTrackList.component';
import { TrackGroupList } from './TrackGroupList.component';

export function LibraryScreen() {
  const library = useLibraryScreen();
  const { view, list, foundGroups, query, retry } = library;
  const [openSheet, setOpenSheet] = useState<QuerySheet | null>(null);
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
        list={list}
        count={library.shownCount}
        foundText={library.foundText}
        search={search}
        onSearch={onSearch}
        onChooseList={library.chooseList}
      />
      {list === 'track' ? (
        <LibraryTrackList
          library={library}
          counts={counts}
          onClear={() => {
            onClear();
            menuButtonRef.current?.focus();
          }}
        />
      ) : (
        <TrackGroupList key={list} kind={list} groups={foundGroups} search={search} />
      )}
      <QuerySheets
        openSheet={openSheet}
        filterBuilderProps={filterBuilderProps}
        sortListProps={sortListProps}
        onClose={() => setOpenSheet(null)}
      />
    </>
  );
}
