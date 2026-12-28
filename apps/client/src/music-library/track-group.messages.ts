import type {
  LibraryList,
  TrackGroup,
  TrackGroupKind,
  TrackGroupName,
} from '@run-my-day/core/library-screen';
import { toTotalLengthText } from '@run-my-day/core/playlist';
import { toCountText } from '@run-my-day/core/task';

import { toTotalText } from './library.messages';
import { toTrackCountText } from './music-library.messages';

export const libraryLists: readonly LibraryList[] = ['track', 'artist', 'album', 'genre'];

export const libraryListNames: Record<LibraryList, string> = {
  track: 'Tracks',
  artist: 'Artists',
  album: 'Albums',
  genre: 'Genres',
};

const blankNames: Record<TrackGroupKind, string> = {
  artist: 'No artist',
  album: 'No album',
  genre: 'No genre',
};

const blankNouns: Record<TrackGroupKind, string> = {
  artist: 'an artist',
  album: 'an album',
  genre: 'a genre',
};

export function toSearchLabel(list: LibraryList): string {
  return `Search ${libraryListNames[list].toLowerCase()}`;
}

export function toGroupTitle(kind: TrackGroupKind, name: string | null): string {
  return name ?? blankNames[kind];
}

export function toGroupDetailText(
  kind: TrackGroupKind,
  { albumArtist, year, albumCount }: TrackGroup
): string {
  if (kind === 'artist') {
    return albumCount === 0 ? '' : toCountText(albumCount, 'album');
  }

  return [albumArtist, year].filter(part => part !== null).join(', ');
}

export function toFoundGroupsText(
  kind: TrackGroupKind,
  foundCount: number,
  groupCount: number
): string {
  const noun = groupCount === 1 ? kind : libraryListNames[kind].toLowerCase();
  const total = `${toTotalText(groupCount)} ${noun}`;
  return foundCount === groupCount ? total : `${toTotalText(foundCount)} of ${total}`;
}

export function toNoGroupsText(kind: TrackGroupKind): string {
  return `No ${libraryListNames[kind].toLowerCase()} match.`;
}

export function toMissingGroupText(
  kind: TrackGroupKind,
  { name, albumArtist }: TrackGroupName
): string {
  if (name === null) {
    return `The library has no tracks without ${blankNouns[kind]} anymore.`;
  }

  const maker = albumArtist === null ? '' : ` by ${albumArtist}`;
  return `The library has no tracks for "${name}"${maker} anymore.`;
}

export function toGroupTracksText({ tracks }: TrackGroup): string {
  const entries = tracks.map(track => ({ track }));
  return `${toTrackCountText(tracks.length)}, ${toTotalLengthText(entries)}`;
}

export function toAlbumHeading({ name, year }: Pick<TrackGroup, 'name' | 'year'>): string {
  const title = toGroupTitle('album', name);
  return year === null ? title : `${title}, ${year}`;
}

export function toGroupPlace(kind: TrackGroupKind): string {
  return `Music › Library › ${libraryListNames[kind]}`;
}
