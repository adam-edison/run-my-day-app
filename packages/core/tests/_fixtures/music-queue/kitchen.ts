import type { CatalogTrack } from '../../../src/music-library/music-library';
import type { MusicQueue, PlaylistPlace } from '../../../src/music-queue/music-queue.domain';
import type { PlaylistTrack } from '../../../src/playlist/playlist';
import { toCatalogTrack } from '../library-screen/library-tracks';
import { toTestTrack } from '../playlist/test-playlist';

export function toPlaces(...titles: string[]): PlaylistPlace[] {
  return titles.map(title => ({ key: title, track: toTestTrack(title) }));
}

export function toCatalogOf(...titles: string[]): CatalogTrack[] {
  return titles.map(title => toFileOf(toTestTrack(title)));
}

export function toFilesOf(places: PlaylistPlace[]): Map<string, CatalogTrack> {
  const pairs = places.map(({ key, track }) => [key, toFileOf(track)] as const);
  return new Map(pairs);
}

export function toQueuedTitles({ tracks, index }: MusicQueue): (string | null)[] {
  return tracks.slice(index).map(({ track }) => track.title);
}

function toFileOf({ fileName, ...tags }: PlaylistTrack): CatalogTrack {
  return toCatalogTrack(fileName, tags);
}
