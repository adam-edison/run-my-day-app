import type { UpdatePlaylistRequest } from '../playlist/playlist.domain';
import { fromAttempt } from '../screen/attempt.helpers';
import type { PlaylistPickerApiInterface, PlaylistPickerEvent } from './playlist-picker.domain';

export function createPickedPlaylistsRequest(playlistApi: PlaylistPickerApiInterface) {
  return fromAttempt<PlaylistPickerEvent, unknown>((_input, signal) =>
    attemptLoad(playlistApi, signal)
  );
}

export function createTrackAddRequest(playlistApi: PlaylistPickerApiInterface) {
  return fromAttempt<PlaylistPickerEvent, UpdatePlaylistRequest>((request, signal) =>
    attemptAdd(playlistApi, request, signal)
  );
}

async function attemptLoad(
  playlistApi: PlaylistPickerApiInterface,
  signal: AbortSignal
): Promise<PlaylistPickerEvent> {
  try {
    const playlists = await playlistApi.listPlaylists(signal);
    return { type: 'loaded', playlists };
  } catch {
    return { type: 'loadFailed' };
  }
}

async function attemptAdd(
  playlistApi: PlaylistPickerApiInterface,
  request: UpdatePlaylistRequest,
  signal: AbortSignal
): Promise<PlaylistPickerEvent> {
  try {
    const result = await playlistApi.savePlaylist(request, signal);
    return result.type === 'saved'
      ? { type: 'trackAdded', playlist: result.playlist }
      : { type: 'addRefused', rejection: result.rejection };
  } catch {
    return { type: 'addUnconfirmed' };
  }
}
