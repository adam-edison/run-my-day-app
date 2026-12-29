import { or, stateIn } from 'xstate';

import type { RoutineRunContext } from './routine-run.domain';
import type { StepSave } from './saved-run.domain';
import { readFirstSave } from './routine-run-steps.helpers';

export const isRunGoing = or([
  stateIn({ active: { run: 'running' } }),
  stateIn({ active: { run: 'overtime' } }),
  stateIn({ active: { run: 'paused' } }),
  stateIn({ active: { run: 'waiting' } }),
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

export const savingState = {
  initial: 'idle',
  states: {
    idle: { always: { guard: 'hasSaveWaiting', target: 'sending' } },
    sending: {
      invoke: { src: 'saveStep', input: toFirstSave },
      on: {
        saved: [
          { guard: isRunGoing, target: 'idle', actions: ['dropSentSave', 'saveRun'] },
          { target: 'idle', actions: 'dropSentSave' },
        ],
        saveRefused: [
          {
            guard: isRunGoing,
            target: 'idle',
            actions: ['recordSaveRefusal', 'dropSentSave', 'saveRun'],
          },
          { target: 'idle', actions: ['recordSaveRefusal', 'dropSentSave'] },
        ],
      },
    },
  },
} as const;

function toFirstSave({ context }: { context: RoutineRunContext }): StepSave {
  return readFirstSave(context);
}
