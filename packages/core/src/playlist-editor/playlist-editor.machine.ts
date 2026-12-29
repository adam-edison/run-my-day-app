import { or, stateIn } from 'xstate';

import {
  toAutosaveGuards,
  toAutosaveRegion,
  toEntriesRegion,
  toLoadingStates,
} from '../editor/editor-regions.helpers';
import type { PlaylistIdRequest } from '../playlist/playlist.domain';
import { readPlaylistIdRequest, toSaveRequest } from './playlist-editor-contents.helpers';
import { setupPlaylistEditor } from './playlist-editor-setup.helpers';
import type { PlaylistDraft, PlaylistEditorApiInterface } from './playlist-editor.domain';

const emptyDraft: PlaylistDraft = { name: '', order: 'inOrder', entries: [] };

const autosaveRegion = toAutosaveRegion('#playlistEditor.done', 'savePlaylist', toSaveRequest);

const { isSaved, leaveDialogStates } = toAutosaveGuards('playlistEditor');

const isUnsavable = or([
  stateIn('#playlistEditor.open.autosave.invalid'),
  stateIn('#playlistEditor.open.autosave.refused'),
]);

const archiveAnswers = {
  archiveSaved: { target: '#playlistEditor.done', actions: 'recordFinished' },
  archiveRefused: { target: 'closed', actions: 'recordRefusal' },
  archiveUnconfirmed: { target: 'closed', actions: 'recordUnconfirmed' },
} as const;

export function createPlaylistEditorMachine(
  playlistApi: PlaylistEditorApiInterface,
  { id }: PlaylistIdRequest
) {
  return setupPlaylistEditor(playlistApi).createMachine({
    id: 'playlistEditor',
    context: {
      playlistId: id,
      draft: emptyDraft,
      savedDraft: emptyDraft,
      sentDraft: null,
      heldPlaylist: null,
      nameError: null,
      isArchived: false,
      rejection: null,
      unconfirmedChange: null,
      finishedChange: null,
      selectedKeys: [],
      retryCount: 0,
      isLeaving: false,
    },
    initial: 'loading',
    states: {
      ...toLoadingStates('loadPlaylist', readPlaylistIdRequest),
      open: {
        type: 'parallel',
        on: {
          nameChanged: { guard: 'isUnlocked', actions: 'raiseNameChange' },
          orderChosen: { guard: 'isUnlocked', actions: 'raiseOrderChange' },
          trackAdded: { guard: 'isUnlocked', actions: 'raiseAddedTrack' },
          draftRestored: { guard: 'isUnlocked', actions: 'raiseRestored' },
        },
        states: {
          entries: toEntriesRegion(),
          autosave: {
            ...autosaveRegion,
            states: {
              ...autosaveRegion.states,
              waiting: {
                ...autosaveRegion.states.waiting,
                on: { ...autosaveRegion.states.waiting.on, archiveRequested: 'resuming' },
              },
            },
          },
          refreshing: {
            initial: 'idle',
            states: {
              idle: { on: { refreshed: 'loading' } },
              loading: {
                invoke: { src: 'refreshPlaylist', input: readPlaylistIdRequest },
                on: {
                  refreshed: { target: 'loading', reenter: true },
                  itemRefreshed: 'idle',
                  refreshFailed: 'idle',
                },
              },
            },
          },
          dialog: {
            initial: 'closed',
            states: {
              ...leaveDialogStates,
              closed: {
                ...leaveDialogStates.closed,
                on: {
                  ...leaveDialogStates.closed.on,
                  archiveRequested: { target: 'archiving', actions: 'clearErrors' },
                  restoreRequested: { target: 'restoring', actions: 'clearErrors' },
                },
              },
              archiving: {
                initial: 'awaitingSave',
                states: {
                  awaitingSave: {
                    always: { guard: or([isSaved, isUnsavable]), target: 'sending' },
                  },
                  sending: { invoke: { src: 'archivePlaylist', input: readPlaylistIdRequest } },
                },
                on: archiveAnswers,
              },
              restoring: {
                invoke: { src: 'restorePlaylist', input: readPlaylistIdRequest },
                on: archiveAnswers,
              },
            },
          },
        },
      },
      done: { type: 'final' },
    },
  });
}
