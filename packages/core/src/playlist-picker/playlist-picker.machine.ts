import { assertEvent, assign, setup } from 'xstate';

import { toActivePlaylists } from '../playlist/playlist-list.helpers';
import type { PlaylistTrack } from '../playlist/playlist.domain';
import { toScreenRefreshingStates } from '../screen/screen-loading.helpers';
import {
  createPickedPlaylistsRequest,
  createTrackAddRequest,
} from './playlist-picker-requests.helpers';
import type {
  PlaylistPickerApiInterface,
  PlaylistPickerEffects,
  PlaylistPickerMachineTypes,
} from './playlist-picker.domain';

export function createPlaylistPickerMachine(
  playlistApi: PlaylistPickerApiInterface,
  effects: PlaylistPickerEffects,
  track: PlaylistTrack
) {
  return setup({
    types: {} as PlaylistPickerMachineTypes,
    actors: {
      loadPlaylists: createPickedPlaylistsRequest(playlistApi),
      addTrack: createTrackAddRequest(playlistApi),
    },
    actions: {
      recordPlaylists: assign(({ event }) => {
        assertEvent(event, 'loaded');
        return { playlists: toActivePlaylists(event.playlists) };
      }),
      clearProblem: assign({ problem: null }),
      recordRefusal: assign(({ event }) => {
        assertEvent(event, 'addRefused');
        return { problem: { type: 'refused' as const, rejection: event.rejection } };
      }),
      recordUnconfirmed: assign({ problem: { type: 'unconfirmed' } }),
      finishAdding: ({ event }) => {
        assertEvent(event, 'trackAdded');
        effects.finishAdding(event.playlist);
      },
    },
  }).createMachine({
    context: { playlists: [], problem: null },
    initial: 'loading',
    states: {
      ...toScreenRefreshingStates('loadPlaylists', 'recordPlaylists'),
      ready: {
        on: {
          refreshed: 'refreshing',
          playlistChosen: { target: 'adding', actions: 'clearProblem' },
        },
      },
      adding: {
        invoke: {
          src: 'addTrack',
          input: ({ event }) => {
            assertEvent(event, 'playlistChosen');
            const { playlistId: id, entryId } = event;
            return { id, entryChanges: { added: [{ id: entryId, track }], deletedIds: [] } };
          },
        },
        on: {
          trackAdded: { target: 'done', actions: 'finishAdding' },
          addRefused: { target: 'refreshing', actions: 'recordRefusal' },
          addUnconfirmed: { target: 'refreshing', actions: 'recordUnconfirmed' },
        },
      },
      done: { type: 'final' },
    },
  });
}
