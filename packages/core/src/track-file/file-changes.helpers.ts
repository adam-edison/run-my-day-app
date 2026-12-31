import type { CatalogTrack } from '../music-library/music-library.domain';
import { toFileKey } from '../music-queue/music-queue.helpers';
import type { FileChange } from './track-file.domain';

export function toTracksBefore(after: CatalogTrack[], changes: FileChange[]): CatalogTrack[] {
  const keys = changes.map(toFileKey);
  const changedKeys = new Set(keys);
  const sameTracks = after.filter(track => {
    const key = toFileKey(track);
    return !changedKeys.has(key);
  });
  const tracksBefore = changes.flatMap(({ trackBefore }) =>
    trackBefore === null ? [] : [trackBefore]
  );
  return [...sameTracks, ...tracksBefore];
}

export function toOpenChanges(after: CatalogTrack[], changes: FileChange[]): FileChange[] {
  const keys = after.map(toFileKey);
  const keysAfter = new Set(keys);
  return changes.filter(change => {
    const key = toFileKey(change);
    const isRetagged = change.trackBefore !== null && keysAfter.has(key);
    return !change.isScanFinished && !isRetagged;
  });
}
