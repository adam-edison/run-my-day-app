import { and, assertEvent, assign, enqueueActions, not, raise, setup, stateIn } from 'xstate';

import { toRetryDelay } from '../editor/editor-regions.helpers';
import { typedChangeSaveDelayMilliseconds } from '../task-editor/task-editor-delays.domain';
import { hasUnsentBlockChange } from './block-draft.helpers';
import {
  toAddedEntryChange,
  toLimitChange,
  toMoveChange,
  toNameChange,
  toRemovalChange,
  toRestoredChange,
  toSettingsChange,
} from './block-editor-changes.helpers';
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
} from './block-editor-contents.helpers';
import {
  isRecordedChange,
  toJoinedHistory,
  toRecordedHistory,
  toRedoChanges,
  toRedoneHistory,
  toUndoChanges,
  toUndoneHistory,
} from './block-editor-history.helpers';
import { createBlockEditorRequests } from './block-editor-requests.helpers';
import type { BlockEditorApiInterface, BlockEditorMachineTypes } from './block-editor.domain';

export function setupBlockEditor(blockApi: BlockEditorApiInterface) {
  return setup({
    types: {} as BlockEditorMachineTypes,
    actors: createBlockEditorRequests(blockApi),
    delays: { typedChangeSaveDelay: typedChangeSaveDelayMilliseconds, retryDelay: toRetryDelay },
    guards: {
      isDraftInvalid: ({ context }) => isNameInvalid(context.draft),
      isEventDraftInvalid: ({ event }) => {
        assertEvent(event, 'draftChanged');
        return isNameInvalid(event.draft);
      },
      isTypedChange: ({ event }) => {
        assertEvent(event, 'draftChanged');
        return event.timing === 'typed';
      },
      isValidTypedChange: and(['isTypedChange', not('isEventDraftInvalid')]),
      isLeaving: ({ context }) => context.isLeaving,
      isNothingUnsent: ({ context }) => !hasUnsentBlockChange(context),
      isHolding: stateIn('#blockEditor.open.entries.dragging'),
      hasHeldRefresh: ({ context }) => context.heldBlock !== null,
      isUnlocked: ({ context }) => !context.isArchived,
      isRecordedChange,
      canUndo: ({ context }) => !context.isArchived && context.undoEntries.length > 0,
      canRedo: ({ context }) => !context.isArchived && context.redoEntries.length > 0,
    },
    actions: {
      raiseNameChange: raise(toNameChange),
      raiseRestored: raise(toRestoredChange),
      raiseSettings: raise(toSettingsChange),
      raiseAddedEntry: raise(toAddedEntryChange),
      raiseLimit: raise(toLimitChange),
      raiseRemoval: raise(toRemovalChange),
      raiseMove: raise(toMoveChange),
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
      recordHistory: assign(toRecordedHistory),
      joinHistory: assign(toJoinedHistory),
      clearHistory: assign({ undoEntries: [], redoEntries: [] }),
      raiseUndo: enqueueActions(({ context, event, enqueue }) => {
        const changes = toUndoChanges({ context, event });
        enqueue.assign(toUndoneHistory);
        changes.forEach(change => enqueue.raise(change));
      }),
      raiseRedo: enqueueActions(({ context, event, enqueue }) => {
        const changes = toRedoChanges({ context, event });
        enqueue.assign(toRedoneHistory);
        changes.forEach(change => enqueue.raise(change));
      }),
      clearErrors: assign({ problem: null, unconfirmedChange: null }),
      countRetry: assign({ retryCount: ({ context }) => context.retryCount + 1 }),
      markLeaving: assign({ isLeaving: true }),
      clearLeaving: assign({ isLeaving: false }),
    },
  });
}
