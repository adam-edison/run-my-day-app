import type { RoutineRunApis, RoutineRunClock } from './routine-run.domain';
import {
  changedBackground,
  createBackgroundListSetup,
  placedTasks,
} from './run-list-background-setup.helpers';
import { emptyRunList } from './run-list-setup.helpers';

const forwardedToShownRun = { actions: 'forwardToShownRun' } as const;

export function createRunListMachine(apis: RoutineRunApis, clock: RoutineRunClock) {
  return createBackgroundListSetup(apis, clock).createMachine({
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
            actions: [
              'listSavedRuns',
              'holdWaitingRuns',
              'endBackgroundSteps',
              ...changedBackground,
              ...placedTasks,
              'raiseRequest',
            ],
          },
        },
      },
      open: {
        on: {
          closed: { target: 'closed', actions: ['stopBackgroundTimer', 'closeRuns'] },
          runRequested: [
            {
              guard: 'isRunListed',
              actions: ['resumeRun', 'holdWaitingRuns', ...placedTasks],
            },
            { guard: 'isStarting' },
            { actions: ['dropEndedRuns', 'startRun'] },
          ],
          runOpened: [
            { guard: 'isOccupied' },
            { guard: 'isRoutineOpened', actions: ['dropEndedRuns', 'startRun'] },
            { actions: ['dropEndedRuns', ...placedTasks] },
          ],
          runResumed: { actions: ['resumeRun', 'holdWaitingRuns', ...placedTasks] },
          tasksLeft: { actions: ['addBackgroundTasks', ...changedBackground, ...placedTasks] },
          backgroundTimeUp: {
            actions: ['endBackgroundSteps', ...changedBackground, ...placedTasks],
          },
          backgroundExtended: { actions: ['extendBackgroundTask', ...changedBackground] },
          'xstate.snapshot.*': [
            {
              guard: 'isFromStartingRun',
              actions: ['recordStartingRun', 'holdWaitingRuns', ...placedTasks],
            },
            {
              guard: 'isRunChanged',
              actions: ['recordRunChange', 'holdWaitingRuns', ...placedTasks],
            },
          ],
          messageClosed: { actions: 'closeMessage' },
          noteClosed: { actions: 'closeOldestNote' },
          stepRefused: { actions: 'forwardRefusal' },
          pageHidden: { actions: 'forwardToEveryRun' },
          tasksChanged: { actions: 'forwardToEveryRun' },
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
