import type { RoutineRunPieceInput } from './routine-run.domain';
import { isRunEnded, isRunGoing } from './run-going.helpers';

export const startingRecord = {
  always: [
    { guard: 'isStartRecorded', target: 'waitingForEnd' },
    { guard: 'isStepWithoutPlay', target: 'recorded', actions: 'removeRun' },
    { target: 'recordingStart' },
  ],
} as const;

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
