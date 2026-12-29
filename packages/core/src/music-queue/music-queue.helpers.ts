import type { CatalogTrack } from '../music-library/music-library.domain';
import { toPlaylistTrack } from '../playlist/playlist-track.helpers';
import type { PlaylistTrack } from '../playlist/playlist.domain';
import type {
  MusicFile,
  MusicQueue,
  PlaylistPlace,
  PlaylistQueueInput,
  QueuedTrack,
} from './music-queue.domain';

const RESTART_AFTER_SECONDS = 3;

export function toFileKey({ folderId, path }: MusicFile): string {
  return `${folderId}/${path}`;
}

export function toLibraryQueue(tracks: CatalogTrack[], index: number): MusicQueue {
  const queued = tracks.map(track => {
    const { folderId, path } = track;
    const file = { folderId, path };
    return { key: toFileKey(file), track: toPlaylistTrack(track), file };
  });
  return { source: { type: 'library' }, tracks: queued, index };
}

export function toPlaylistQueue({
  id,
  order,
  places,
  startKey,
  catalog,
  random,
}: PlaylistQueueInput): MusicQueue {
  const startIndex = places.findIndex(place => place.key === startKey);
  const chosen = places.slice(startIndex, startIndex + 1);
  const isStartChosen = startKey !== null && startIndex >= 0;
  const first = isStartChosen ? chosen : [];
  const others = places.filter(place => !first.includes(place));
  const isShuffled = order === 'shuffle';
  const ordered = isShuffled ? [...first, ...toShuffled(others, random)] : places;
  const startPlace = isShuffled || !isStartChosen ? 0 : startIndex;
  const filesByTrack = toFilesByTrack(catalog);
  const before = ordered.slice(0, startPlace).flatMap(place => toQueued(place, filesByTrack));
  const after = ordered.slice(startPlace).flatMap(place => toQueued(place, filesByTrack));
  const source = { type: 'playlist', playlistId: id } as const;
  return { source, tracks: [...before, ...after], index: before.length };
}

export function isQueueOver({ tracks, index }: MusicQueue): boolean {
  return index >= tracks.length;
}

export function hasNextTrack({ tracks, index }: MusicQueue): boolean {
  return index + 1 < tracks.length;
}

export function toPreviousIndex({ index }: MusicQueue, seconds: number): number {
  return seconds > RESTART_AFTER_SECONDS ? index : Math.max(0, index - 1);
}

export function withoutCurrentTrack(queue: MusicQueue): MusicQueue {
  return { ...queue, tracks: queue.tracks.filter((_, index) => index !== queue.index) };
}

function toShuffled(places: PlaylistPlace[], random: () => number): PlaylistPlace[] {
  const ranked = places.map(place => ({ place, rank: random() }));
  ranked.sort((first, second) => first.rank - second.rank);
  return ranked.map(({ place }) => place);
}

function toFilesByTrack(catalog: CatalogTrack[]): Map<string, MusicFile> {
  const files = new Map<string, MusicFile>();

  for (const track of catalog) {
    const playlistTrack = toPlaylistTrack(track);
    const key = toTrackKey(playlistTrack);

    if (!files.has(key)) {
      files.set(key, { folderId: track.folderId, path: track.path });
    }
  }

  return files;
}

function toQueued(place: PlaylistPlace, filesByTrack: Map<string, MusicFile>): QueuedTrack[] {
  const key = toTrackKey(place.track);
  const file = filesByTrack.get(key);
  return file === undefined ? [] : [{ key: place.key, track: place.track, file }];
}

function toTrackKey({ title, artist, album, lengthInSeconds, fileName }: PlaylistTrack): string {
  return JSON.stringify([title, artist, album, lengthInSeconds, fileName]);
}
