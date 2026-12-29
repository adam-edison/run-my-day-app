import type { CatalogTrack } from '../music-library/music-library.domain';
import {
  toPlaylistTrack,
  toPlaylistTrackTitle,
  toTrackLengthText,
} from '../playlist/playlist-track.helpers';
import type { Playlist, PlaylistEntry, PlaylistTrack } from '../playlist/playlist.domain';
import { createClosestFileSearch, createDetailsSearch, toDetailsKey } from './closest-file.helpers';
import type {
  ChangedTrack,
  ClosestFileSearch,
  TrackFile,
  TrackFileChange,
  TrackFileDetail,
  TrackFileScan,
} from './track-file.domain';

const SEARCHES_PER_TURN = 10;

const nameOrder = new Intl.Collator();

const detailTexts: Record<TrackFileDetail, (details: PlaylistTrack) => string | null> = {
  title: details => details.title,
  artist: details => details.artist,
  album: details => details.album,
  length: details => toTrackLengthText(details.lengthInSeconds),
  fileName: details => details.fileName,
};

const detailOrder: readonly TrackFileDetail[] = ['title', 'artist', 'album', 'length', 'fileName'];

export async function findTrackFiles({
  entries,
  savedFiles,
  tracks,
}: TrackFileScan): Promise<TrackFile[]> {
  const savedByEntry = toFilesByEntry(savedFiles);
  const search = createRememberedSearch(tracks);
  const catalogKeys = toCatalogKeys(tracks);
  const files: TrackFile[] = [];
  let searchCount = 0;

  for (const entry of entries) {
    const saved = savedByEntry.get(entry.id);
    const knownFiles = toKnownFiles(entry, saved, catalogKeys);
    const searchKnownFiles = createDetailsSearch(knownFiles);
    const lastDetails = saved?.details ?? entry.track;
    const isKnown = knownFiles.length > 0;
    const found = isKnown ? searchKnownFiles(entry.track) : search(lastDetails);
    files.push(...toTrackFile(entry, saved, found));
    searchCount += isKnown ? 0 : 1;

    if (!isKnown && searchCount % SEARCHES_PER_TURN === 0) {
      await waitForNextTurn();
    }
  }

  return files;
}

export async function findPlaylistFiles(scan: TrackFileScan): Promise<Map<string, CatalogTrack>> {
  const trackFiles = await findTrackFiles(scan);
  const trackFilesByEntry = toFilesByEntry(trackFiles);
  const tracksByKey = new Map<string, CatalogTrack>();

  for (const track of scan.tracks) {
    const details = toPlaylistTrack(track);
    const key = toDetailsKey(details);
    tracksByKey.set(key, tracksByKey.get(key) ?? track);
  }

  const pairs = scan.entries.flatMap(({ id, track }) => {
    const details = trackFilesByEntry.get(id)?.details ?? track;
    const key = toDetailsKey(details);
    const file = tracksByKey.get(key);
    return file === undefined ? [] : [[id, file] as const];
  });
  return new Map(pairs);
}

export function toChangedTracks(playlists: Playlist[], files: TrackFile[]): ChangedTrack[] {
  const filesByEntry = toFilesByEntry(files);
  const changedEntries = playlists.flatMap(({ name, entries }) =>
    entries.flatMap(entry => {
      const file = filesByEntry.get(entry.id);
      return toChangedTrack(name, entry, file);
    })
  );
  const changedTracks = new Map<string, ChangedTrack>();

  for (const changed of changedEntries) {
    const otherNames = changedTracks.get(changed.id)?.playlistNames ?? [];
    const names = new Set([...otherNames, ...changed.playlistNames]);
    const playlistNames = [...names].sort(nameOrder.compare);
    changedTracks.set(changed.id, { ...changed, playlistNames });
  }

  return [...changedTracks.values()].sort((first, second) =>
    nameOrder.compare(first.title, second.title)
  );
}

function waitForNextTurn(): Promise<void> {
  return new Promise(resolve => {
    setTimeout(resolve);
  });
}

function toFilesByEntry(files: TrackFile[]): Map<string, TrackFile> {
  const pairs = files.map(file => [file.entryId, file] as const);
  return new Map(pairs);
}

function toCatalogKeys(tracks: CatalogTrack[]): Set<string> {
  const keys = tracks.map(track => {
    const details = toPlaylistTrack(track);
    return toDetailsKey(details);
  });
  return new Set(keys);
}

function toKnownFiles(
  { track }: PlaylistEntry,
  saved: TrackFile | undefined,
  catalogKeys: Set<string>
): PlaylistTrack[] {
  const usedDetails = saved === undefined ? [] : [saved.details, ...saved.earlierDetails];
  return [track, ...usedDetails].filter(details => {
    const key = toDetailsKey(details);
    return catalogKeys.has(key);
  });
}

function toTrackFile(
  { id, track }: PlaylistEntry,
  saved: TrackFile | undefined,
  found: PlaylistTrack
): TrackFile[] {
  const previousDetails = saved?.details ?? track;
  const foundKey = toDetailsKey(found);

  if (foundKey === toDetailsKey(previousDetails)) {
    return saved === undefined ? [] : [{ ...saved, previousDetails: null }];
  }

  const usedDetails = saved === undefined ? [] : [saved.details, ...saved.earlierDetails];
  const earlierDetails = usedDetails.filter(details => toDetailsKey(details) !== foundKey);
  return [{ entryId: id, details: found, previousDetails, earlierDetails }];
}

function toChangedTrack(
  playlistName: string,
  { track }: PlaylistEntry,
  file: TrackFile | undefined
): ChangedTrack[] {
  if (file === undefined || file.previousDetails === null) {
    return [];
  }

  const { details, previousDetails } = file;
  const id = [track, previousDetails, details].map(toDetailsKey).join();
  const changes = toChanges(previousDetails, details);
  return [{ id, title: toPlaylistTrackTitle(track), playlistNames: [playlistName], changes }];
}

function createRememberedSearch(tracks: CatalogTrack[]): ClosestFileSearch {
  const foundByKey = new Map<string, PlaylistTrack>();
  let search: ClosestFileSearch | null = null;

  return details => {
    const key = toDetailsKey(details);
    const remembered = foundByKey.get(key);

    if (remembered !== undefined) {
      return remembered;
    }

    search ??= createClosestFileSearch(tracks);
    const found = search(details);
    foundByKey.set(key, found);
    return found;
  };
}

function toChanges(before: PlaylistTrack, after: PlaylistTrack): TrackFileChange[] {
  const changes = detailOrder.map(detail => {
    const toText = detailTexts[detail];
    return { detail, before: toText(before), after: toText(after) };
  });
  return changes.filter(
    ({ before, after }) => before?.normalize('NFC') !== after?.normalize('NFC')
  );
}
