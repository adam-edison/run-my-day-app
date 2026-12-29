import type { ScannedTrack } from '@run-my-day/core/music-library';
import type { FolderScanResult } from '@run-my-day/core/music-library-screen';
import type { FilePlaysInterface } from '@run-my-day/core/track-play';

import { toCatalogTrack } from './catalog-track';

export function toScan(...tracks: ScannedTrack[]): FolderScanResult[] {
  return [{ type: 'read', folderId: 'music', tracks, unaddedFiles: [] }];
}

export async function readPlayCount(
  trackPlays: FilePlaysInterface,
  scanned: ScannedTrack
): Promise<number> {
  const file = toCatalogTrack(scanned.path, scanned);
  const { playCount } = await trackPlays.readFilePlays(file);
  return playCount;
}
