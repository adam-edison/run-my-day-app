import { toPlaylistTrackTitle, toTrackLengthText } from '../playlist/playlist-track.helpers';
import type { Playlist, PlaylistEntry, PlaylistTrack } from '../playlist/playlist.domain';
import { toDetailsKey } from './details-key.helpers';
import { toFilesByEntry } from './track-file.helpers';
import type {
  ChangedTrack,
  TrackFile,
  TrackFileChange,
  TrackFileDetail,
} from './track-file.domain';

const nameOrder = new Intl.Collator();

const detailTexts: Record<TrackFileDetail, (details: PlaylistTrack) => string | null> = {
  title: details => details.title,
  artist: details => details.artist,
  album: details => details.album,
  length: details => toTrackLengthText(details.lengthInSeconds),
  fileName: details => details.fileName,
};

const detailOrder: readonly TrackFileDetail[] = ['title', 'artist', 'album', 'length', 'fileName'];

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
  return [{ id, title: toPlaylistTrackTitle(details), playlistNames: [playlistName], changes }];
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
