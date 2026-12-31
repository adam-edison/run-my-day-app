import type { CatalogTrack } from '../music-library/music-library.domain';
import { toPlaylistTrack } from '../playlist/playlist-track.helpers';
import type { PlaylistEntry, PlaylistTrack } from '../playlist/playlist.domain';
import { findChangedFiles } from './changed-files.helpers';
import { toDetailsKey, withDetails } from './details-key.helpers';
import { createFileSearch, findKnownFiles, findSameFiles } from './file-search.helpers';
import type {
  EntryFile,
  FileSearch,
  LibraryFile,
  LibraryFiles,
  PlaylistFilesInput,
  TrackFile,
  TrackFileScan,
} from './track-file.domain';

export function findTrackFiles({ entries, savedFiles, before, after }: TrackFileScan): TrackFile[] {
  const savedByEntry = toFilesByEntry(savedFiles);
  const filesBefore = createFileSearch(before);
  const filesAfter = createFileSearch(after);
  const follow = createFollowedDetails({ before, after }, filesAfter);

  return entries.map(entry => {
    const saved = savedByEntry.get(entry.id);
    const known = toKnownDetails(entry, saved);
    const [usedBefore] = findKnownFiles(filesBefore, known);
    const followed = withFile(known, usedBefore).map(follow);
    const [found] = findKnownFiles(filesAfter, followed);
    const lastDetails = saved?.details ?? usedBefore?.details ?? entry.track;
    const details = found?.details ?? lastDetails;
    const isChanged = toDetailsKey(details) !== toDetailsKey(lastDetails);
    return {
      entryId: entry.id,
      details,
      previousDetails: isChanged ? lastDetails : null,
      knownDetails: withFile(followed, found),
    };
  });
}

export function createEntryFileSearch({
  savedFiles,
  tracks,
}: LibraryFiles): (entry: PlaylistEntry) => EntryFile {
  const savedByEntry = toFilesByEntry(savedFiles);
  const files = createFileSearch(tracks);

  return entry => {
    const saved = savedByEntry.get(entry.id);
    const known = toKnownDetails(entry, saved);
    const [found] = findKnownFiles(files, known);
    const lastTrack = saved?.details ?? entry.track;
    return { shownTrack: found?.details ?? lastTrack, file: found?.file ?? null };
  };
}

export function findPlaylistFiles({
  entries,
  ...library
}: PlaylistFilesInput): Map<string, CatalogTrack> {
  const findEntryFile = createEntryFileSearch(library);
  const pairs = entries.flatMap(entry => {
    const { file } = findEntryFile(entry);
    return file === null ? [] : [[entry.id, file] as const];
  });
  return new Map(pairs);
}

export function toFilesByEntry(files: TrackFile[]): Map<string, TrackFile> {
  const pairs = files.map(file => [file.entryId, file] as const);
  return new Map(pairs);
}

function createFollowedDetails(
  { before, after }: Pick<TrackFileScan, 'before' | 'after'>,
  filesAfter: FileSearch
): (details: PlaylistTrack) => PlaylistTrack {
  const pairs = findChangedFiles(before, after).map(changed => {
    const details = toPlaylistTrack(changed.before);
    return [toDetailsKey(details), toPlaylistTrack(changed.after)] as const;
  });
  const newDetails = new Map(pairs);

  return details => {
    const key = toDetailsKey(details);
    return findSameFiles(filesAfter, details).length > 0
      ? details
      : (newDetails.get(key) ?? details);
  };
}

function toKnownDetails({ track }: PlaylistEntry, saved: TrackFile | undefined): PlaylistTrack[] {
  return saved?.knownDetails ?? [track];
}

function withFile(known: PlaylistTrack[], found: LibraryFile | undefined): PlaylistTrack[] {
  return withDetails(known, found === undefined ? [] : [found.details]);
}
