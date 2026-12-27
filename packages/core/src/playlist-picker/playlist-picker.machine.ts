import { assertEvent, assign, setup } from 'xstate';

import { toActivePlaylists } from '../playlist/playlist-list.helpers';
import type { PlaylistTrack } from '../playlist/playlist.domain';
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
      loading: {
        invoke: { src: 'loadPlaylists' },
        on: {
          loaded: { target: 'ready', actions: 'recordPlaylists' },
          loadFailed: 'loadFailed',
          refreshed: { target: 'loading', reenter: true },
        },
      },
      loadFailed: { on: { refreshed: 'loading' } },
      ready: {
        on: { refreshed: 'loading', playlistChosen: { target: 'adding', actions: 'clearProblem' } },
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
          addRefused: { target: 'loading', actions: 'recordRefusal' },
          addUnconfirmed: { target: 'loading', actions: 'recordUnconfirmed' },
        },
      },
      done: { type: 'final' },
    },
  });
}
