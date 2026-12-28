import { compareListValues, toListValueKey } from '../list-query/list-operators.helpers';
import { toListValues } from '../list-query/list-values.helpers';
import type {
  LibraryTrack,
  TrackGroup,
  TrackGroupItem,
  TrackGroupKind,
  TrackGroupName,
} from './library-screen.domain';
import { compareTracksByTitle } from './library-tracks.helpers';

const FIRST_DISC = 1;

const blankName: TrackGroupName = { name: null, albumArtist: null };

const groupNames: Record<TrackGroupKind, (track: LibraryTrack) => TrackGroupName[]> = {
  artist: track => [{ name: track.artist, albumArtist: null }],
  album: toAlbumNames,
  genre: toGenreNames,
};

export function toTrackGroups(tracks: LibraryTrack[], kind: TrackGroupKind): TrackGroup[] {
  const members = new Map<string, { names: TrackGroupName[]; tracks: LibraryTrack[] }>();

  for (const track of tracks) {
    for (const name of groupNames[kind](track)) {
      const key = toGroupKey(name);
      const group = members.get(key) ?? { names: [], tracks: [] };
      group.names.push(name);
      group.tracks.push(track);
      members.set(key, group);
    }
  }

  const groups = [...members].map(([key, group]): TrackGroup => {
    const [name = null] = toSpellings(group.names, 'name');
    const [albumArtist = null] = toSpellings(group.names, 'albumArtist');
    const [commonYear = null] = toYearsByCount(group.tracks);
    const isAlbum = kind === 'album' && name !== null;
    return {
      key,
      name,
      albumArtist,
      year: isAlbum ? commonYear : null,
      albumCount: kind === 'artist' ? toAlbumCount(group.tracks) : 0,
      tracks: group.tracks.sort(isAlbum ? compareAlbumTracks : compareTracksByTitle),
    };
  });
  return groups.sort(compareGroups);
}

export function toFoundGroups(groups: TrackGroup[], search: string): TrackGroup[] {
  const trimmedSearch = search.trim();
  const text = toListValueKey(trimmedSearch);
  return text === ''
    ? groups
    : groups.filter(({ name }) => name !== null && toListValueKey(name).includes(text));
}

export function toNamedGroups(groups: TrackGroup[], name: TrackGroupName): TrackGroup[] {
  const key = toGroupKey(name);
  return groups.filter(group => group.key === key);
}

export function toTrackGroupItems(
  tracks: LibraryTrack[],
  kind: TrackGroupKind,
  group: TrackGroup
): TrackGroupItem[] {
  if (kind !== 'artist') {
    return toTrackItems(group.tracks);
  }

  const albums = toAlbumsOfArtist(tracks, group);

  if (group.albumCount < 2) {
    const artistTracks = albums.flatMap(album => album.tracks);
    return toTrackItems(artistTracks);
  }

  return albums.flatMap(({ key, name, year, tracks: albumTracks }) => [
    { type: 'album' as const, key, name, year },
    ...toTrackItems(albumTracks),
  ]);
}

function toAlbumNames({ album, albumArtist, artist }: LibraryTrack): TrackGroupName[] {
  return [album === null ? blankName : { name: album, albumArtist: albumArtist ?? artist }];
}

function toGenreNames({ genres }: LibraryTrack): TrackGroupName[] {
  return genres.length === 0
    ? [blankName]
    : toListValues(genres).map(name => ({ name, albumArtist: null }));
}

function toGroupKey({ name, albumArtist }: TrackGroupName): string {
  const keys = [name, albumArtist].map(value => (value === null ? null : toListValueKey(value)));
  return JSON.stringify(keys);
}

function toSpellings(names: TrackGroupName[], part: keyof TrackGroupName): string[] {
  const texts = names.map(name => name[part]).filter(text => text !== null);
  return toListValues(texts);
}

function toYearsByCount(tracks: LibraryTrack[]): number[] {
  const counts = new Map<number, number>();

  for (const { year } of tracks) {
    if (year !== null) {
      counts.set(year, (counts.get(year) ?? 0) + 1);
    }
  }

  const years = [...counts].sort(
    ([first, firstCount], [second, secondCount]) => secondCount - firstCount || first - second
  );
  return years.map(([year]) => year);
}

function toAlbumCount(tracks: LibraryTrack[]): number {
  const names = tracks.flatMap(toAlbumNames).filter(({ name }) => name !== null);
  const keys = names.map(toGroupKey);
  return new Set(keys).size;
}

function toAlbumsOfArtist(tracks: LibraryTrack[], artist: TrackGroup): TrackGroup[] {
  const artistTracks = new Set(artist.tracks);
  const albums = toTrackGroups(tracks, 'album').map(album => ({
    ...album,
    tracks: album.tracks.filter(track => artistTracks.has(track)),
  }));
  return albums.filter(album => album.tracks.length > 0).sort(compareAlbumAges);
}

function toTrackItems(tracks: LibraryTrack[]): TrackGroupItem[] {
  return tracks.map((track, index) => ({
    type: 'track',
    key: `${track.folderId}/${track.path}`,
    track,
    index,
  }));
}

function compareGroups(first: TrackGroup, second: TrackGroup): number {
  return (
    compareBlankLast(first.name, second.name) ||
    compareBlankLast(first.albumArtist, second.albumArtist)
  );
}

function compareAlbumAges(first: TrackGroup, second: TrackGroup): number {
  return (
    Number(first.name === null) - Number(second.name === null) ||
    compareBlankLast(first.year, second.year)
  );
}

function compareAlbumTracks(first: LibraryTrack, second: LibraryTrack): number {
  return (
    Number(first.trackNumber === null) - Number(second.trackNumber === null) ||
    toNumberedDisc(first) - toNumberedDisc(second) ||
    compareBlankLast(first.trackNumber, second.trackNumber) ||
    compareTracksByTitle(first, second)
  );
}

function toNumberedDisc({ discNumber, trackNumber }: LibraryTrack): number {
  return trackNumber === null ? FIRST_DISC : (discNumber ?? FIRST_DISC);
}

function compareBlankLast<Value extends string | number>(
  first: Value | null,
  second: Value | null
): number {
  return first === null || second === null
    ? Number(first === null) - Number(second === null)
    : compareListValues(first, second);
}
