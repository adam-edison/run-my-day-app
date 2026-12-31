import { toBlockAnnouncements } from '../block/block-announcements.helpers';
import type { BlockIdRequest } from '../block/block.domain';
import { toAutosaveRegion, toLoadingStates } from '../editor/editor-regions.helpers';
import { historyRegion } from '../editor/history-region.helpers';
import { readBlockIdRequest, toSaveRequest } from './block-editor-contents.helpers';
import { dialogRegion, entriesRegion, refreshingRegion } from './block-editor-regions.helpers';
import { setupBlockEditor } from './block-editor-setup.helpers';
import type { BlockDraft, BlockEditorApiInterface } from './block-editor.domain';

const emptyDraft: BlockDraft = {
  name: '',
  bufferMinutes: 0,
  isRepeating: false,
  ...toBlockAnnouncements({}),
  entries: [],
};

const autosaveRegion = toAutosaveRegion('#blockEditor.done', 'saveBlock', toSaveRequest);

export function createBlockEditorMachine(
  blockApi: BlockEditorApiInterface,
  { id }: BlockIdRequest
) {
  return setupBlockEditor(blockApi).createMachine({
    id: 'blockEditor',
    context: {
      blockId: id,
      draft: emptyDraft,
      savedDraft: emptyDraft,
      sentDraft: null,
      heldBlock: null,
      nameError: null,
      isArchived: false,
      problem: null,
      unconfirmedChange: null,
      finishedChange: null,
      undoEntries: [],
      redoEntries: [],
      retryCount: 0,
      isLeaving: false,
    },
    initial: 'loading',
    states: {
      ...toLoadingStates('loadBlock', readBlockIdRequest),
      open: {
        type: 'parallel',
        on: {
          nameChanged: { guard: 'isUnlocked', actions: 'raiseNameChange' },
          settingsChanged: { guard: 'isUnlocked', actions: 'raiseSettings' },
          entryAdded: { guard: 'isUnlocked', actions: 'raiseAddedEntry' },
          entryRemoved: { guard: 'isUnlocked', actions: 'raiseRemoval' },
          draftRestored: { guard: 'isUnlocked', actions: ['clearHistory', 'raiseRestored'] },
        },
        states: {
          entries: entriesRegion,
          autosave: {
            ...autosaveRegion,
            states: {
              ...autosaveRegion.states,
              waiting: {
                ...autosaveRegion.states.waiting,
                on: { ...autosaveRegion.states.waiting.on, archiveConfirmed: 'resuming' },
              },
            },
          },
          refreshing: refreshingRegion,
          dialog: dialogRegion,
          history: historyRegion,
        },
      },
      done: { type: 'final' },
    },
  });
}
