import {
  createLibraryScreenMachine,
  toFoundTracks,
  toTrackPage,
  toTrackValues,
  type TrackProperty,
} from '@run-my-day/core/library-screen';
import { toConditionCount } from '@run-my-day/core/list-query';
import type { MusicLibrarySummary } from '@run-my-day/core/music-library';
import { useMachine } from '@xstate/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';
import { toMatchCountText, trackFilterFields, trackSortFields } from '../library.messages';
import type { LibraryQuery, LibraryView } from '../music-library.domain';
import { useMusicLibrary } from './use-music-library.hook';
import { useTracksPerPage } from './use-tracks-per-page.hook';

export function useLibraryScreen() {
  const { musicCatalog, dayAndTimeApi, deviceTimeZone, clock } = useAppClients();
  const [machine] = useState(() =>
    createLibraryScreenMachine({ catalog: musicCatalog, dayAndTimeApi })
  );
  const [snapshot, send] = useMachine(machine);
  const refresh = useCallback(() => send({ type: 'refreshed' }), [send]);
  useRefreshOnReturn(refresh);
  useRefreshOnCatalogChange(refresh);
  const { tracksPerPage } = useTracksPerPage();
  useEffect(() => send({ type: 'tracksPerPageChanged' }), [send, tracksPerPage]);

  const { tracks, dayAndTimeHistory, search, filter, sorts, pageNumber } = snapshot.context;
  const foundTracks = useMemo(
    () =>
      toFoundTracks({
        tracks,
        dayAndTimeHistory,
        search,
        filter,
        sorts,
        deviceTimeZone: deviceTimeZone.readTimeZone(),
        now: clock.now().toISOString(),
      }),
    [tracks, dayAndTimeHistory, search, filter, sorts, deviceTimeZone, clock]
  );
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
    page,
    scrollResetKey: JSON.stringify([page.pageNumber, search, filter, sorts]),
    foundCount: foundTracks.length,
    trackCount: tracks.length,
    query,
    retry: refresh,
    choosePage(chosenPage: number): void {
      send({ type: 'pageChosen', pageNumber: chosenPage });
    },
  };
}

function useRefreshOnCatalogChange(refresh: () => void): void {
  const { state, isLoaded } = useMusicLibrary();
  const { summary } = state;
  const shownSummary = useRef<MusicLibrarySummary | null>(null);

  useEffect(() => {
    if (!isLoaded) {
      return;
    }

    if (shownSummary.current !== null && shownSummary.current !== summary) {
      refresh();
    }
    shownSummary.current = summary;
  }, [isLoaded, summary, refresh]);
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
