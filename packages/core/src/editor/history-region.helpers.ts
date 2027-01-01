import { not } from 'xstate';

import type { NamedHistoryEntry } from './editor.domain';

export const historyRegion = {
  initial: 'settled',
  on: {
    undoRequested: { guard: 'canUndo', target: '.settled', actions: 'raiseUndo' },
    redoRequested: { guard: 'canRedo', target: '.settled', actions: 'raiseRedo' },
    pageLeft: { target: '.settled', actions: 'clearHistory' },
  },
  states: {
    settled: {
      on: {
        draftChanged: [
          { guard: not('isRecordedChange') },
          { guard: 'isTypedChange', target: 'typing', actions: 'recordHistory' },
          { actions: 'recordHistory' },
        ],
      },
    },
    typing: {
      after: { typedChangeSaveDelay: 'settled' },
      on: {
        draftChanged: [
          { guard: not('isRecordedChange') },
          { guard: 'isTypedChange', target: 'typing', reenter: true, actions: 'joinHistory' },
          { target: 'settled', actions: 'recordHistory' },
        ],
      },
    },
  },
} as const;

export function joinNameChange<Entry extends NamedHistoryEntry>(
  undoEntries: Entry[],
  name: string
): Entry[] {
  const joined = undoEntries.slice(-1).map(entry => ({ ...entry, redo: { ...entry.redo, name } }));
  return [...undoEntries.slice(0, -1), ...joined];
}
