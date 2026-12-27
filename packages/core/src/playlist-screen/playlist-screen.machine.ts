import { assertEvent, assign, setup } from 'xstate';

import { fromAttempt } from '../screen/attempt.helpers';
import { toScreenRefreshingStates } from '../screen/screen-loading.helpers';
import type {
  PlaylistListApiInterface,
  PlaylistScreenEvent,
  PlaylistScreenMachineTypes,
} from './playlist-screen.domain';

export function createPlaylistScreenMachine(playlistApi: PlaylistListApiInterface) {
  return setup({
    types: {} as PlaylistScreenMachineTypes,
    actors: { loadPlaylists: createPlaylistsLoadRequest(playlistApi) },
    actions: {
      recordPlaylists: assign(({ event }) => {
        assertEvent(event, 'loaded');
        return { playlists: event.playlists };
      }),
    },
  }).createMachine({
    context: { playlists: [] },
    initial: 'loading',
    states: toScreenRefreshingStates('loadPlaylists', 'recordPlaylists'),
  });
}

function createPlaylistsLoadRequest(playlistApi: PlaylistListApiInterface) {
  return fromAttempt<PlaylistScreenEvent, unknown>((_input, signal) =>
    attemptPlaylistsLoad(playlistApi, signal)
  );
}

async function attemptPlaylistsLoad(
  playlistApi: PlaylistListApiInterface,
  signal: AbortSignal
): Promise<PlaylistScreenEvent> {
  try {
    const playlists = await playlistApi.listPlaylists(signal);
    return { type: 'loaded', playlists };
  } catch {
    return { type: 'loadFailed' };
  }
}
