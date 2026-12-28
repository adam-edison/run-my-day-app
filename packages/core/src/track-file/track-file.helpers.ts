import { toPlaylistTrackTitle, toTrackLengthText } from '../playlist/playlist-track.helpers';
import type { Playlist, PlaylistEntry, PlaylistTrack } from '../playlist/playlist.domain';
import { createClosestFileSearch, toDetailsKey } from './closest-file.helpers';
import type {
  ChangedTrack,
  ClosestFileSearch,
  TrackFile,
  TrackFileChange,
  TrackFileDetail,
  TrackFileScan,
} from './track-file.domain';

const ENTRIES_PER_TURN = 10;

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
  const searchCatalog = createClosestFileSearch(tracks);
  const search = rememberSearches(searchCatalog);
  const files: TrackFile[] = [];

  for (const [index, entry] of entries.entries()) {
    const saved = savedByEntry.get(entry.id);
    files.push(...toTrackFile(entry, saved, search));

    if ((index + 1) % ENTRIES_PER_TURN === 0) {
      await waitForNextTurn();
    }
  }

  return files;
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

function toTrackFile(
  { id, track }: PlaylistEntry,
  saved: TrackFile | undefined,
  search: ClosestFileSearch
): TrackFile[] {
  const wanted = saved?.details ?? track;
  const found = search(wanted);

  if (toDetailsKey(found) !== toDetailsKey(wanted)) {
    return [{ entryId: id, details: found, previousDetails: wanted }];
  }

  return saved === undefined ? [] : [{ ...saved, previousDetails: null }];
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

function rememberSearches(search: ClosestFileSearch): ClosestFileSearch {
  const foundByKey = new Map<string, PlaylistTrack>();

  return details => {
    const key = toDetailsKey(details);
    const found = foundByKey.get(key) ?? search(details);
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
