import type {
  Playlist,
  PlaylistApiInterface,
  PlaylistRejection,
} from '../playlist/playlist.domain';

export type PlaylistPickerApiInterface = Pick<
  PlaylistApiInterface,
  'listPlaylists' | 'savePlaylist'
>;

export interface PlaylistPickerEffects {
  finishAdding(playlist: Playlist): void;
}

export type PlaylistPickerProblem =
  { type: 'refused'; rejection: PlaylistRejection } | { type: 'unconfirmed' };

interface PlaylistPickerContext {
  playlists: Playlist[];
  problem: PlaylistPickerProblem | null;
}

export type PlaylistPickerEvent =
  | { type: 'refreshed' }
  | { type: 'loaded'; playlists: Playlist[] }
  | { type: 'loadFailed' }
  | { type: 'playlistChosen'; playlistId: string; entryId: string }
  | { type: 'trackAdded'; playlist: Playlist }
  | { type: 'addRefused'; rejection: PlaylistRejection }
  | { type: 'addUnconfirmed' };

export interface PlaylistPickerMachineTypes {
  context: PlaylistPickerContext;
  events: PlaylistPickerEvent;
}
