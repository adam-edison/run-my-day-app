import { fromCallback } from 'xstate';

import type { UpdatePlaylistRequest } from '../playlist/playlist.domain';
import type { PlaylistPickerApiInterface, PlaylistPickerEvent } from './playlist-picker.domain';

export function createPickedPlaylistsRequest(playlistApi: PlaylistPickerApiInterface) {
  return fromCallback<PlaylistPickerEvent>(({ sendBack }) => {
    const controller = new AbortController();
    const answer = attemptLoad(playlistApi, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

export function createTrackAddRequest(playlistApi: PlaylistPickerApiInterface) {
  return fromCallback<PlaylistPickerEvent, UpdatePlaylistRequest>(({ input, sendBack }) => {
    const controller = new AbortController();
    const answer = attemptAdd(playlistApi, input, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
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
