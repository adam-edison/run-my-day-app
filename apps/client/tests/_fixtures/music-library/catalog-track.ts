import type { CatalogTrack } from '@run-my-day/core/music-library';

import { toScannedTrack } from './scanned-track';

export function toCatalogTrack(path: string, tags: Partial<CatalogTrack> = {}): CatalogTrack {
  return {
    ...toScannedTrack('music', path),
    addedAt: '2026-12-01T08:00:00.000Z',
    isMissing: false,
    ...tags,
  };
}
