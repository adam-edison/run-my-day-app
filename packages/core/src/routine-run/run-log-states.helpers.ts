import { or, stateIn } from 'xstate';

import type { RoutineRunPieceInput } from './routine-run.domain';

export const isRunGoing = or([
  stateIn({ active: { run: 'running' } }),
  stateIn({ active: { run: 'overtime' } }),
  stateIn({ active: { run: 'paused' } }),
]);

const isRunEnded = or([
  stateIn({ active: { run: 'complete' } }),
  stateIn({ active: { run: 'stopped' } }),
]);

export const innerRunStates = {
  waitingForEnd: {
    always: [
      { guard: 'hasInnerRunRecord', target: 'recordingInnerRun' },
      { guard: isRunEnded, target: 'recordingEnd' },
    ],
  },
  recordingInnerRun: {
    invoke: {
      src: 'recordInnerRun',
      input: ({ context }: RoutineRunPieceInput) => context.innerRunRecords[0],
      onDone: [
        {
          guard: isRunGoing,
          target: 'waitingForEnd',
          actions: ['dropInnerRunRecord', 'saveRun'],
        },
        { target: 'waitingForEnd', actions: 'dropInnerRunRecord' },
      ],
    },
  },
} as const;
