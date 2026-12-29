import type { Playlist, PlaylistTrack } from '../../../src/playlist/playlist';

export function toTestTrack(title: string, lengthInSeconds = 180): PlaylistTrack {
  const fileName = `${title.toLowerCase().replaceAll(' ', '-')}.mp3`;
  return { title, artist: 'Lumen Trio', album: 'Daylight', lengthInSeconds, fileName };
}

export function toTestPlaylist(name: string, tracks: PlaylistTrack[]): Playlist {
  const entries = tracks.map(track => ({ id: crypto.randomUUID(), track }));
  const createdAt = '2026-12-27T08:00:00.000Z';
  const id = crypto.randomUUID();
  return { id, createdAt, name, isArchived: false, order: 'inOrder', entries };
}

export function toTrackTitles(entries: { track: PlaylistTrack }[]): (string | null)[] {
  return entries.map(entry => entry.track.title);
}
