import { toFoundTracks } from '@run-my-day/core/library-screen';
import { useMemo } from 'react';

import { useAppClients } from '../../app.context';
import { useLibraryTracks } from './use-library-tracks.hook';

export function useFoundTracks() {
  const { deviceTimeZone, clock } = useAppClients();
  const library = useLibraryTracks();
  const { tracks, dayAndTimeHistory, search, filter, sorts } = library.snapshot.context;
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

  return { ...library, foundTracks };
}
