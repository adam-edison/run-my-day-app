import type { Playlist, PlaylistApiInterface } from '../playlist/playlist.domain';

export type PlaylistListApiInterface = Pick<PlaylistApiInterface, 'listPlaylists'>;

interface PlaylistScreenContext {
  playlists: Playlist[];
}

export type PlaylistScreenEvent =
  { type: 'refreshed' } | { type: 'loaded'; playlists: Playlist[] } | { type: 'loadFailed' };

export interface PlaylistScreenMachineTypes {
  context: PlaylistScreenContext;
  events: PlaylistScreenEvent;
}
