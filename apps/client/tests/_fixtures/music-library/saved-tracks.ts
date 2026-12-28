import type { ScannedTrack } from '@run-my-day/core/music-library';

import type { MusicCatalogClient } from '../../../src/music-library/api/music-catalog.client';

export async function saveTracks(
  catalog: MusicCatalogClient,
  tracks: ScannedTrack[],
  scannedAt: string
): Promise<void> {
  for (const track of tracks) {
    const version = { size: 100, modifiedAt: 0 };
    await catalog.saveFile({ scannedFile: { type: 'track', track }, version }, scannedAt);
  }
}
