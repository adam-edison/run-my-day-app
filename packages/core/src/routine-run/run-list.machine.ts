import type { RoutineRunApis, RoutineRunClock } from './routine-run.domain';
import { createRunListSetup, emptyRunList } from './run-list-setup.helpers';

const forwardedToShownRun = { actions: 'forwardToShownRun' } as const;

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
        on: {
          closed: { target: 'closed', actions: 'closeRuns' },
          runRequested: [
            { guard: 'isRunListed', actions: ['resumeRun', 'holdWaitingRuns'] },
            { guard: 'isStarting' },
            { actions: ['dropEndedRuns', 'startRun'] },
          ],
          runOpened: [
            { guard: 'isOccupied' },
            { guard: 'isRoutineOpened', actions: ['dropEndedRuns', 'startRun'] },
            { actions: 'dropEndedRuns' },
          ],
          runResumed: { actions: ['resumeRun', 'holdWaitingRuns'] },
          'xstate.snapshot.*': [
            { guard: 'isFromStartingRun', actions: ['recordStartingRun', 'holdWaitingRuns'] },
            { guard: 'isRunChanged', actions: ['recordRunChange', 'holdWaitingRuns'] },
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
