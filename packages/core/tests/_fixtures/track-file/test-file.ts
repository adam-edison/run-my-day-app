import type { CatalogTrack } from '../../../src/music-library/music-library.domain';
import { toScannedTrack } from '../music-library/scanned-track';

export function toTestFile(path: string, tags: Partial<CatalogTrack> = {}): CatalogTrack {
  return {
    ...toScannedTrack('music', path),
    addedAt: '2026-12-01T08:00:00.000Z',
    isMissing: false,
    ...tags,
  };
}
