import type { CatalogTrack } from '../music-library/music-library.domain';
import { toPlaylistTrack } from '../playlist/playlist-track.helpers';
import type { PlaylistTrack } from '../playlist/playlist.domain';
import { toDetailsKey, toSongKeys } from './details-key.helpers';
import type { FileSearch, LibraryFile } from './track-file.domain';

export function createFileSearch(tracks: CatalogTrack[]): FileSearch {
  const files = [...tracks]
    .sort(compareFiles)
    .map(file => ({ file, details: toPlaylistTrack(file) }));
  return {
    filesByDetails: toFilesByKey(files, ({ details }) => [toDetailsKey(details)]),
    filesBySong: toFilesByKey(files, ({ details }) => toSongKeys(details)),
  };
}

export function findEntryFiles(
  search: FileSearch,
  track: PlaylistTrack,
  knownDetails: PlaylistTrack[]
): LibraryFile[] {
  const sameFiles = [track, ...knownDetails].flatMap(details => findSameFiles(search, details));
  const hasHadFile = sameFiles.length > 0 || knownDetails.length > 0;
  return hasHadFile ? sameFiles : findSameSongs(search, track);
}

export function findSameFiles(
  { filesByDetails }: FileSearch,
  details: PlaylistTrack
): LibraryFile[] {
  const key = toDetailsKey(details);
  return filesByDetails.get(key) ?? [];
}

function findSameSongs({ filesBySong }: FileSearch, details: PlaylistTrack): LibraryFile[] {
  const sameSongs = toSongKeys(details).flatMap(key => filesBySong.get(key) ?? []);
  return sameSongs.sort((first, second) => compareLikeness(details, first, second));
}

function toFilesByKey(
  files: LibraryFile[],
  toKeys: (file: LibraryFile) => string[]
): Map<string, LibraryFile[]> {
  const filesByKey = new Map<string, LibraryFile[]>();

  for (const file of files) {
    for (const key of toKeys(file)) {
      const sameKey = filesByKey.get(key) ?? [];
      sameKey.push(file);
      filesByKey.set(key, sameKey);
    }
  }

  return filesByKey;
}

function compareLikeness(
  { album, lengthInSeconds }: PlaylistTrack,
  first: LibraryFile,
  second: LibraryFile
): number {
  const isFirstAlbum = first.details.album === album;
  const isSecondAlbum = second.details.album === album;
  const firstLength = Math.abs(first.details.lengthInSeconds - lengthInSeconds);
  const secondLength = Math.abs(second.details.lengthInSeconds - lengthInSeconds);
  return Number(isSecondAlbum) - Number(isFirstAlbum) || firstLength - secondLength;
}

function compareFiles(first: CatalogTrack, second: CatalogTrack): number {
  return compareNames(first.folderId, second.folderId) || compareNames(first.path, second.path);
}

function compareNames(first: string, second: string): number {
  if (first === second) {
    return 0;
  }

  return first < second ? -1 : 1;
}
