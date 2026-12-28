import { createLibraryScreenMachine, toTrackDay } from '@run-my-day/core/library-screen';
import type { MusicLibrarySummary } from '@run-my-day/core/music-library';
import { useMachine } from '@xstate/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';
import { useMusicLibrary } from './use-music-library.hook';

export function useLibraryTracks() {
  const { musicCatalog, dayAndTimeApi, deviceTimeZone, clock } = useAppClients();
  const [machine] = useState(() =>
    createLibraryScreenMachine({ catalog: musicCatalog, dayAndTimeApi })
  );
  const [snapshot, send] = useMachine(machine);
  const { dayAndTimeHistory } = snapshot.context;
  const refresh = useCallback(() => send({ type: 'refreshed' }), [send]);
  useRefreshOnReturn(refresh);
  useRefreshOnCatalogChange(refresh);

  const trackDay = useMemo(
    () =>
      toTrackDay({
        dayAndTimeHistory,
        deviceTimeZone: deviceTimeZone.readTimeZone(),
        now: clock.now().toISOString(),
      }),
    [dayAndTimeHistory, deviceTimeZone, clock]
  );

  return { snapshot, send, refresh, trackDay };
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
