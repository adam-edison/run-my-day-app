import type { CatalogTrack } from '../music-library/music-library.domain';
import { toFileKey } from '../music-queue/music-queue.helpers';
import type { FolderScanTracks } from './track-file.domain';

export function toTracksBefore({
  after,
  savedTracks,
  folderIds,
}: FolderScanTracks): CatalogTrack[] {
  const openFolders = new Set(folderIds);
  const sameTracks = after.filter(track => !openFolders.has(track.folderId));
  return [...sameTracks, ...savedTracks];
}

export function toOpenTracks({ after, savedTracks, folderIds }: FolderScanTracks): CatalogTrack[] {
  const startedFolders = new Set(folderIds);
  const pairs = after.map(track => {
    const key = toFileKey(track);
    return [key, track] as const;
  });
  const tracksByFile = new Map(pairs);
  const openTracks = savedTracks.filter(track => startedFolders.has(track.folderId));
  return openTracks.map(track => {
    const key = toFileKey(track);
    return tracksByFile.get(key) ?? track;
  });
}
