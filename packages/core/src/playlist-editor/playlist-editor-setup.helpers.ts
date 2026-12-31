import { and, assign, not, or, raise, setup, stateIn } from 'xstate';

import { draftSaveDelays, toDraftGuards } from '../editor/draft-guards.helpers';
import {
  toAddedTrackChange,
  toAllSelected,
  toMoveChange,
  toNameChange,
  toOrderChange,
  toRemovalChange,
  toRestoredChange,
  toToggledSelection,
} from './playlist-editor-changes.helpers';
import {
  isNameInvalid,
  toDraftContents,
  toFinishedContents,
  toHeldContents,
  toHeldRefreshEvent,
  toLoadedContents,
  toRefreshedContents,
  toRefusalContents,
  toSavedContents,
  toUnconfirmedContents,
} from './playlist-editor-contents.helpers';
import { hasUnsentPlaylistChange } from './playlist-editor-merge.helpers';
import { createPlaylistEditorRequests } from './playlist-editor-requests.helpers';
import type {
  PlaylistEditorApiInterface,
  PlaylistEditorMachineTypes,
} from './playlist-editor.domain';

const isHolding = or([
  stateIn('#playlistEditor.open.entries.dragging'),
  stateIn('#playlistEditor.open.entries.selecting'),
]);

export function setupPlaylistEditor(playlistApi: PlaylistEditorApiInterface) {
  return setup({
    types: {} as PlaylistEditorMachineTypes,
    actors: createPlaylistEditorRequests(playlistApi),
    delays: draftSaveDelays,
    guards: {
      ...toDraftGuards(isNameInvalid),
      isValidTypedChange: and(['isTypedChange', not('isEventDraftInvalid')]),
      isLeaving: ({ context }) => context.isLeaving,
      isNothingUnsent: ({ context }) => !hasUnsentPlaylistChange(context),
      isHolding,
      hasHeldRefresh: ({ context }) => context.heldPlaylist !== null,
      isUnlocked: ({ context }) => !context.isArchived,
    },
    actions: {
      raiseNameChange: raise(toNameChange),
      raiseOrderChange: raise(toOrderChange),
      raiseRestored: raise(toRestoredChange),
      raiseAddedTrack: raise(toAddedTrackChange),
      raiseMove: raise(toMoveChange),
      raiseRemoval: raise(toRemovalChange),
      toggleSelection: assign(toToggledSelection),
      selectAll: assign(toAllSelected),
      clearSelection: assign({ selectedKeys: [] }),
      recordLoadedDraft: assign(toLoadedContents),
      recordDraft: assign(toDraftContents),
      recordSaving: assign(({ context }) => ({ sentDraft: context.sentDraft ?? context.draft })),
      recordSaved: assign(toSavedContents),
      recordRefreshed: assign(toRefreshedContents),
      holdRefresh: assign(toHeldContents),
      raiseHeldRefresh: raise(toHeldRefreshEvent),
      recordRefusal: assign(toRefusalContents),
      recordFinished: assign(toFinishedContents),
      recordUnconfirmed: assign(toUnconfirmedContents),
      clearErrors: assign({ rejection: null, unconfirmedChange: null }),
      countRetry: assign({ retryCount: ({ context }) => context.retryCount + 1 }),
      markLeaving: assign({ isLeaving: true }),
      clearLeaving: assign({ isLeaving: false }),
    },
  });
}
