import type { MusicLibrarySummary } from '@run-my-day/core/music-library';
import { useCallback, useEffect, useRef } from 'react';

import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';
import { useLoadedSummary } from './use-loaded-summary.hook';

export function useLibraryRefresh(send: (event: { type: 'refreshed' }) => void): () => void {
  const refresh = useCallback(() => send({ type: 'refreshed' }), [send]);
  useRefreshOnReturn(refresh);
  useRefreshOnCatalogChange(refresh);
  return refresh;
}

function useRefreshOnCatalogChange(refresh: () => void): void {
  const summary = useLoadedSummary();
  const shownSummary = useRef<MusicLibrarySummary | null>(null);

  useEffect(() => {
    if (summary === null) {
      return;
    }

    if (shownSummary.current !== null && shownSummary.current !== summary) {
      refresh();
    }
    shownSummary.current = summary;
  }, [summary, refresh]);
}
