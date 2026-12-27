import { assertEvent, assign, fromCallback, setup } from 'xstate';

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
  return fromCallback<PlaylistScreenEvent>(({ sendBack }) => {
    const controller = new AbortController();
    const answer = attemptPlaylistsLoad(playlistApi, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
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
