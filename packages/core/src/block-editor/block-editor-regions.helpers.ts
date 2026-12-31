import { toArchiveRegion } from '../editor/archive-region.helpers';
import { readBlockIdRequest } from './block-editor-contents.helpers';

export const entriesRegion = {
  initial: 'editing',
  states: {
    editing: {
      on: {
        entryMoved: { guard: 'isUnlocked', actions: 'raiseMove' },
        dragStarted: { guard: 'isUnlocked', target: 'dragging' },
      },
    },
    dragging: {
      on: {
        entryMoved: { actions: 'raiseMove' },
        dragEnded: [
          { guard: 'hasHeldRefresh', target: 'editing', actions: 'raiseHeldRefresh' },
          { target: 'editing' },
        ],
      },
    },
  },
} as const;

export const refreshingRegion = {
  initial: 'idle',
  states: {
    idle: { on: { refreshed: 'loading' } },
    loading: {
      invoke: { src: 'refreshBlock', input: readBlockIdRequest },
      on: {
        refreshed: { target: 'loading', reenter: true },
        itemRefreshed: 'idle',
        refreshFailed: 'idle',
      },
    },
  },
} as const;

export const dialogRegion = toArchiveRegion('blockEditor', {
  archive: 'archiveBlock',
  restore: 'restoreBlock',
  input: readBlockIdRequest,
  on: {
    archiveSaved: { target: '#blockEditor.done', actions: 'recordFinished' },
    archiveRefused: { target: 'closed', actions: 'recordRefusal' },
    archiveUnconfirmed: { target: 'closed', actions: 'recordUnconfirmed' },
  },
});
