import { readCreatedTaskRequest } from './routine-editor-history.helpers';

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
