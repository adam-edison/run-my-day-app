import {
  type LibraryList,
  toQueryProperties,
  toTrackPage,
  toTrackValues,
  type TrackProperty,
} from '@run-my-day/core/library-screen';
import { toConditionCount } from '@run-my-day/core/list-query';
import { useEffect, useMemo } from 'react';

import { useLibraryPlayer } from '../../music-player/hooks/use-library-player.hook';
import {
  toFoundCountText,
  toMatchCountText,
  trackFilterFields,
  trackSortFields,
} from '../library.messages';
import type { LibraryQuery, LibraryView } from '../music-library.domain';
import { toFoundGroupsText } from '../track-group.messages';
import { useFoundTracks } from './use-found-tracks.hook';
import { useLibraryGroups } from './use-library-groups.hook';
import { useLibraryRefresh } from './use-library-refresh.hook';
import { useTracksPerPage } from './use-tracks-per-page.hook';

export function useLibraryScreen() {
  const { snapshot, send, foundTracks, trackDay } = useFoundTracks();
  const refresh = useLibraryRefresh(send);
  const player = useLibraryPlayer(foundTracks);
  const { tracksPerPage } = useTracksPerPage();
  useEffect(() => send({ type: 'tracksPerPageChanged' }), [send, tracksPerPage]);

  const { tracks, list, search, filter, sorts, pageNumber } = snapshot.context;
  const { groupCount, foundGroups } = useLibraryGroups(snapshot.context);
  const filterFields = useMemo(
    () => ({
      ...trackFilterFields,
      listValues: (property: TrackProperty) => toTrackValues(tracks, property),
    }),
    [tracks]
  );
  const query: LibraryQuery = {
    search,
    conditionCount: toConditionCount(filter),
    filterBuilderProps: {
      filter,
      fields: filterFields,
      matchText: toMatchCountText(foundTracks.length, tracks.length),
      onEdit: edit => send({ type: 'filterEdited', edit }),
    },
    sortListProps: {
      sorts,
      fields: trackSortFields,
      onEdit: edit => send({ type: 'sortsEdited', edit }),
    },
    onSearch: text => send({ type: 'searched', search: text }),
    onClear: () => send({ type: 'queryCleared' }),
  };

  const page = toTrackPage(foundTracks, pageNumber, tracksPerPage);

  return {
    view: toLibraryView(snapshot.value, tracks.length, foundTracks.length),
    player,
    page,
    scrollResetKey: JSON.stringify([page.pageNumber, search, filter, sorts]),
    list,
    foundCount: foundTracks.length,
    foundGroups,
    shownCount: list === 'track' ? foundTracks.length : groupCount,
    foundText:
      list === 'track'
        ? toFoundCountText(foundTracks.length, tracks.length)
        : toFoundGroupsText(list, foundGroups.length, groupCount),
    query,
    queryProperties: toQueryProperties(filter, sorts),
    trackDay,
    retry: refresh,
    chooseList(chosenList: LibraryList): void {
      send({ type: 'listChosen', list: chosenList });
    },
    choosePage(chosenPage: number): void {
      send({ type: 'pageChosen', pageNumber: chosenPage });
    },
  };
}

function toLibraryView(
  phase: 'loading' | 'loadFailed' | 'ready' | 'refreshing',
  trackCount: number,
  foundCount: number
): LibraryView {
  if (phase === 'loading' || phase === 'loadFailed') {
    return phase;
  }

  if (trackCount === 0) {
    return 'empty';
  }

  return foundCount === 0 ? 'noMatch' : 'tracks';
}
