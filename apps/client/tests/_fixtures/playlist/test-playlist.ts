import { randomUUID } from 'node:crypto';

import { screen, within } from '@testing-library/react-native';
import type { Playlist, PlaylistTrack } from '@run-my-day/core/playlist';

export function toTrack(title: string, tags: Partial<PlaylistTrack> = {}): PlaylistTrack {
  const fileName = `${title.toLowerCase().replaceAll(' ', '-')}.mp3`;
  return {
    title,
    artist: 'Lumen Trio',
    album: 'Daylight',
    lengthInSeconds: 180,
    fileName,
    ...tags,
  };
}

export function toPlaylist(name: string, tracks: PlaylistTrack[] = []): Playlist {
  const entries = tracks.map(track => ({ id: randomUUID(), track }));
  return {
    id: randomUUID(),
    createdAt: '2026-12-20T08:00:00.000Z',
    name,
    isArchived: false,
    order: 'inOrder',
    entries,
  };
}

export function toSavedTitles(playlist: Playlist | undefined): (string | null)[] | undefined {
  return playlist?.entries.map(entry => entry.track.title);
}

export function readPlaylistNames(): string[] {
  const list = within(screen.getByLabelText('Playlists'));
  return list.getAllByRole('link').map(link => link.props.accessibilityLabel as string);
}

export function readTrackNames(): string[] {
  const list = within(screen.getByLabelText('Tracks in this playlist'));
  return list.getAllByLabelText(/^Move /).map(handle => handle.props['aria-label'].slice(5));
}
