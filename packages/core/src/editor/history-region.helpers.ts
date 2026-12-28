import { not } from 'xstate';

export const historyRegion = {
  initial: 'settled',
  on: {
    undoRequested: { guard: 'canUndo', target: '.settled', actions: 'raiseUndo' },
    redoRequested: { guard: 'canRedo', target: '.settled', actions: 'raiseRedo' },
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
