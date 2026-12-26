import { not } from 'xstate';

import { readCreatedTaskRequest } from './routine-editor-history.helpers';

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

export const createdTaskRegion = {
  initial: 'idle',
  states: {
    idle: { on: { createdTaskChangeRequested: 'sending' } },
    sending: {
      invoke: { src: 'saveCreatedTask', input: readCreatedTaskRequest },
      on: {
        createdTaskChangeSaved: { target: 'idle', actions: 'recordCreatedTaskSaved' },
        createdTaskChangeFailed: { target: 'idle', actions: 'recordCreatedTaskProblem' },
      },
    },
  },
} as const;
