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
    const key = toFileKey(track);
    return toQueuedTrack(key, track, null);
  });
  return { source: { type: 'library' }, tracks: queued, index };
}

export function toPlaylistQueue({
  id,
  order,
  places,
  startKey,
  files,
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
  const before = ordered.slice(0, startPlace).flatMap(place => toQueuedPlace(place, files));
  const after = ordered.slice(startPlace).flatMap(place => toQueuedPlace(place, files));
  const playlist = { type: 'playlist', playlistId: id } as const;
  const source = isShuffled ? { ...playlist, isShuffled } : playlist;
  return { source, tracks: [...before, ...after], index: before.length };
}

export function toCurrentTrack({ tracks, index }: MusicQueue): QueuedTrack {
  const current = tracks[index];

  if (current === undefined) {
    throw new Error('Only a track of the queue can play.');
  }

  return current;
}

export function isQueueOver({ tracks, index }: MusicQueue): boolean {
  return index >= tracks.length;
}

export function hasNextTrack({ tracks, index }: MusicQueue): boolean {
  return index + 1 < tracks.length;
}

export function toRepeatedQueue(queue: MusicQueue, random: () => number): MusicQueue {
  const isShuffled = queue.source.type === 'playlist' && queue.source.isShuffled === true;
  const tracks = isShuffled ? toShuffled(queue.tracks, random) : queue.tracks;
  return { ...queue, tracks, index: 0 };
}

export function toPreviousIndex({ index }: MusicQueue, seconds: number): number {
  return seconds > RESTART_AFTER_SECONDS ? index : Math.max(0, index - 1);
}

export function withoutCurrentTrack(queue: MusicQueue): MusicQueue {
  return { ...queue, tracks: queue.tracks.filter((_, index) => index !== queue.index) };
}

function toShuffled<Place extends PlaylistPlace>(places: Place[], random: () => number): Place[] {
  const ranked = places.map(place => ({ place, rank: random() }));
  ranked.sort((first, second) => first.rank - second.rank);
  return ranked.map(({ place }) => place);
}

function toQueuedPlace(
  { key, track }: PlaylistPlace,
  files: ReadonlyMap<string, CatalogTrack>
): QueuedTrack[] {
  const file = files.get(key);
  return file === undefined ? [] : [toQueuedTrack(key, file, track)];
}

function toQueuedTrack(
  key: string,
  file: CatalogTrack,
  playlistTrack: PlaylistTrack | null
): QueuedTrack {
  const { folderId, path } = file;
  return { key, track: toPlaylistTrack(file), playlistTrack, file: { folderId, path } };
}
