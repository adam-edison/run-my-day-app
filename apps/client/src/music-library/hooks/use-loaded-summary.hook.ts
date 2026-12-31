import type { MusicLibrarySummary } from '@run-my-day/core/music-library';
import { useSelector } from '@xstate/react';

import { useProvidedMusicLibrary } from './use-provided-music-library.hook';

export function useLoadedSummary(): MusicLibrarySummary | null {
  const actor = useProvidedMusicLibrary();
  return useSelector(actor, snapshot => {
    const isLoading =
      snapshot.matches('closed') || snapshot.matches('loading') || snapshot.matches('loadFailed');
    return isLoading ? null : snapshot.context.summary;
  });
}
