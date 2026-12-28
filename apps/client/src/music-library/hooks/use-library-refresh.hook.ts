import type { MusicLibrarySummary } from '@run-my-day/core/music-library';
import { useCallback, useEffect, useRef } from 'react';

import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';
import { useMusicLibrary } from './use-music-library.hook';

export function useLibraryRefresh(send: (event: { type: 'refreshed' }) => void): () => void {
  const refresh = useCallback(() => send({ type: 'refreshed' }), [send]);
  useRefreshOnReturn(refresh);
  useRefreshOnCatalogChange(refresh);
  return refresh;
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
