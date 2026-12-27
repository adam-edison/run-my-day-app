import type { EntryListEvent } from '@run-my-day/core/editor';

import type { EntryActions } from './row-controls.domain';

export function toEntryActions(send: (event: EntryListEvent) => void): EntryActions {
  return {
    moveEntry: (key, toIndex) => send({ type: 'entryMoved', key, toIndex }),
    startDrag: () => send({ type: 'dragStarted' }),
    endDrag(key, toIndex) {
      send({ type: 'entryMoved', key, toIndex });
      send({ type: 'dragEnded' });
    },
    startSelecting: () => send({ type: 'selectStarted' }),
    stopSelecting: () => send({ type: 'selectEnded' }),
    toggleEntry: key => send({ type: 'entryToggled', key }),
    selectAll: () => send({ type: 'allSelected' }),
    selectNone: () => send({ type: 'noneSelected' }),
    removeSelected: () => send({ type: 'selectedRemoved' }),
  };
}
