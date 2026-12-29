import type { RoutineRunApis, RoutineRunClock } from './routine-run.domain';
import { emptyRunList } from './run-list.domain';
import { createRunListSetup } from './run-list-setup.helpers';

const forwardedToShownRun = { actions: 'forwardToShownRun' } as const;

const movedHere = ['followDevice', 'dropEndedRuns', 'takeRuns', 'moveRunsHere'] as const;

const movingState = {
  invoke: { src: 'readNewestRuns' },
  on: {
    runRequested: { actions: 'keepRequest' },
    runOpened: {},
    runHere: {},
    runsRead: [
      { guard: 'isReadBeforeMove' },
      {
        guard: 'isRequestElsewhere',
        target: 'settled',
        actions: [...movedHere, 'raiseMovedRequest', 'holdWaitingRuns'],
      },
      { target: 'settled', actions: ['followDevice', 'raiseMovedRequest', 'holdWaitingRuns'] },
    ],
  },
} as const;

export function createRunListMachine(apis: RoutineRunApis, clock: RoutineRunClock) {
  return createRunListSetup(apis, clock).createMachine({
    id: 'runList',
    context: ({ input }) => ({ ...input, ...emptyRunList }),
    initial: 'closed',
    states: {
      closed: {
        on: {
          opened: 'restoring',
          runRequested: { actions: 'keepRequest' },
          runOpened: { actions: 'keepRequest' },
        },
      },
      restoring: {
        invoke: { src: 'readSavedRuns' },
        on: {
          closed: 'closed',
          runRequested: { actions: 'keepRequest' },
          runOpened: { actions: 'keepRequest' },
          runsRead: {
            target: 'open',
            actions: ['listSavedRuns', 'holdWaitingRuns', 'raiseRequest'],
          },
        },
      },
      open: {
        initial: 'settled',
        states: { settled: {}, moving: movingState },
        on: {
          closed: { target: 'closed', actions: 'closeRuns' },
          runsRead: [
            { guard: 'isReadBeforeMove' },
            { actions: ['followDevice', 'holdWaitingRuns'] },
          ],
          runHere: { guard: 'hasRunsElsewhere', target: '.moving', actions: 'keepRequest' },
          runRequested: [
            { guard: 'isRunListed', actions: ['takeRuns', 'resumeRun', 'holdWaitingRuns'] },
            { guard: 'isStarting' },
            { guard: 'hasRunsElsewhere', target: '.moving', actions: 'keepRequest' },
            { actions: ['dropEndedRuns', 'startRun'] },
          ],
          startConfirmed: { actions: ['dropEndedRuns', 'startRun'] },
          runOpened: [
            { guard: 'isOccupied' },
            { guard: 'isRoutineOpened', actions: ['dropEndedRuns', 'startRun'] },
            { actions: 'dropEndedRuns' },
          ],
          runResumed: { actions: ['takeRuns', 'resumeRun', 'holdWaitingRuns'] },
          'xstate.snapshot.*': [
            {
              guard: 'isFromStartingRun',
              actions: ['recordStartingRun', 'joinRunsElsewhere', 'holdWaitingRuns'],
            },
            {
              guard: 'isRunChanged',
              actions: ['recordRunChange', 'joinRunsElsewhere', 'holdWaitingRuns'],
            },
          ],
          messageClosed: { actions: 'closeMessage' },
          noteClosed: { actions: 'closeOldestNote' },
          stepRefused: { actions: 'forwardRefusal' },
          pageHidden: { actions: 'forwardToEveryRun' },
          retried: forwardedToShownRun,
          doneConfirmed: forwardedToShownRun,
          stepSkipped: forwardedToShownRun,
          taskSkipped: forwardedToShownRun,
          paused: forwardedToShownRun,
          resumed: forwardedToShownRun,
          extended: forwardedToShownRun,
          stopConfirmed: forwardedToShownRun,
        },
      },
    },
  });
}
