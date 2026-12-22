import {
  type AddedDates,
  type CatalogTrack,
  catalogTagsSchema,
  type FilesRead,
  type MusicFolder,
  type ReadFileTags,
  type ScannedFile,
  type ScannedTrack,
  type TimeLeft,
} from './music-library.domain';

export const MUSIC_FOLDER_LIMIT = 20;

const MILLISECONDS_PER_SECOND = 1000;

const SHORTEST_MEASURED_MILLISECONDS = 1000;

const audioFileExtensions = new Set([
  'mp3',
  'm4a',
  'aac',
  'flac',
  'ogg',
  'oga',
  'opus',
  'wav',
  'webm',
]);

export function hasRoomForMusicFolder(folders: MusicFolder[]): boolean {
  return folders.length < MUSIC_FOLDER_LIMIT;
}

export function isAudioFile(path: string): boolean {
  const name = path.slice(path.lastIndexOf('/') + 1);
  const extensionStart = name.lastIndexOf('.');
  const extension = name.slice(extensionStart + 1).toLowerCase();
  const isHidden = name.startsWith('.');
  return !isHidden && extensionStart > 0 && audioFileExtensions.has(extension);
}

export function toScannedFile(folderId: string, path: string, tags: ReadFileTags): ScannedFile {
  const { lengthInSeconds, ...catalogTags } = catalogTagsSchema.parse(tags);

  if (lengthInSeconds === null) {
    return { type: 'unadded', file: { folderId, path, reason: 'noLength' } };
  }

  return { type: 'track', track: { folderId, path, ...catalogTags, lengthInSeconds } };
}

export function toCatalogTracks(
  tracks: ScannedTrack[],
  { addedAtByPath, scannedAt }: AddedDates
): CatalogTrack[] {
  return tracks.map(track => ({
    ...track,
    addedAt: addedAtByPath.get(track.path) ?? scannedAt,
  }));
}

export function toTimeLeft(
  { readCount, fileCount }: FilesRead,
  elapsedMilliseconds: number
): TimeLeft {
  if (readCount === 0 || elapsedMilliseconds < SHORTEST_MEASURED_MILLISECONDS) {
    return { type: 'unknown' };
  }

  const millisecondsPerFile = elapsedMilliseconds / readCount;
  const millisecondsLeft = millisecondsPerFile * (fileCount - readCount);
  return { type: 'estimated', seconds: millisecondsLeft / MILLISECONDS_PER_SECOND };
}
