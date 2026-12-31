import type { ArchivableEditorEvent, EntryListEvent } from '@run-my-day/core/editor';

import type { UndoControls, UndoEvent } from './editor.domain';
import type { ArchiveActions, EntryActions, MoveActions, MoveEvent } from './row-controls.domain';

export function toMoveActions(send: (event: MoveEvent) => void): MoveActions {
  return {
    moveEntry: (key, toIndex) => send({ type: 'entryMoved', key, toIndex }),
    startDrag: () => send({ type: 'dragStarted' }),
    endDrag(key, toIndex) {
      send({ type: 'entryMoved', key, toIndex });
      send({ type: 'dragEnded' });
    },
  };
}

export function toEntryActions(send: (event: EntryListEvent) => void): EntryActions {
  return {
    ...toMoveActions(send),
    startSelecting: () => send({ type: 'selectStarted' }),
    stopSelecting: () => send({ type: 'selectEnded' }),
    toggleEntry: key => send({ type: 'entryToggled', key }),
    selectAll: () => send({ type: 'allSelected' }),
    selectNone: () => send({ type: 'noneSelected' }),
    removeSelected: () => send({ type: 'selectedRemoved' }),
  };
}

export function toArchiveActions(send: (event: ArchivableEditorEvent) => void): ArchiveActions {
  return {
    requestArchive: () => send({ type: 'archiveRequested' }),
    cancelArchive: () => send({ type: 'archiveCanceled' }),
    confirmArchive: () => send({ type: 'archiveConfirmed' }),
    restore: () => send({ type: 'restoreRequested' }),
  };
}

export function toUndoControls(
  { canUndo, canRedo }: Pick<UndoControls, 'canUndo' | 'canRedo'>,
  send: (event: UndoEvent) => void
): UndoControls {
  return {
    canUndo,
    canRedo,
    onUndo: () => send({ type: 'undoRequested' }),
    onRedo: () => send({ type: 'redoRequested' }),
  };
}
