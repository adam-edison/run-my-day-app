import { or, stateIn } from 'xstate';

export const isRunGoing = or([
  stateIn({ active: { run: 'running' } }),
  stateIn({ active: { run: 'overtime' } }),
  stateIn({ active: { run: 'paused' } }),
  stateIn({ active: { run: 'waiting' } }),
  stateIn({ active: { run: 'notFitting' } }),
]);

export const isRunEnded = or([
  stateIn({ active: { run: 'complete' } }),
  stateIn({ active: { run: 'stopped' } }),
]);

export const keepingState = {
  initial: 'waiting',
  states: {
    waiting: {
      after: {
        runSaveInterval: {
          guard: isRunGoing,
          target: 'waiting',
          reenter: true,
          actions: 'saveRun',
        },
      },
    },
  },
} as const;
