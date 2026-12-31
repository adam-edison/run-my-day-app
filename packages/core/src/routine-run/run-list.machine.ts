import type { RoutineRunApis, RoutineRunClock } from './routine-run.domain';
import { emptyRunList } from './run-list.domain';
import {
  changedBackground,
  createBackgroundListSetup,
  placedTasks,
} from './run-list-background-setup.helpers';

const forwardedToShownRun = { actions: 'forwardToShownRun' } as const;

const endedStep = [
  { guard: 'isPressedAgain' },
  { actions: ['recordStepEnd', 'forwardToShownRun'] },
] as const;

const resumedRun = ['takeRuns', 'resumeRun', 'holdWaitingRuns', ...placedTasks] as const;

const followedDevice = [
  'followDevice',
  'holdWaitingRuns',
  'endBackgroundSteps',
  'startBackgroundTimer',
  ...placedTasks,
] as const;

const movedHere = [
  'followDevice',
  'dropEndedRuns',
  'takeRuns',
  'moveRunsHere',
  'holdWaitingRuns',
  'endBackgroundSteps',
  ...changedBackground,
  ...placedTasks,
] as const;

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
        actions: [...movedHere, 'raiseMovedRequest'],
      },
      { target: 'settled', actions: [...followedDevice, 'raiseMovedRequest'] },
    ],
  },
} as const;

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
        initial: 'settled',
        states: { settled: {}, moving: movingState },
        on: {
          closed: { target: 'closed', actions: ['stopBackgroundTimer', 'closeRuns'] },
          runsRead: [{ guard: 'isReadBeforeMove' }, { actions: followedDevice }],
          runHere: { guard: 'hasRunsElsewhere', target: '.moving', actions: 'keepRequest' },
          runRequested: [
            { guard: 'isRunListed', actions: resumedRun },
            { guard: 'isStarting' },
            { guard: 'hasRunsElsewhere', target: '.moving', actions: 'keepRequest' },
            { actions: ['dropEndedRuns', 'startRun'] },
          ],
          startConfirmed: { actions: ['dropEndedRuns', 'startRun'] },
          runOpened: [
            { guard: 'isOccupied' },
            { guard: 'isRoutineOpened', actions: ['dropEndedRuns', 'startRun'] },
            { actions: ['dropEndedRuns', ...placedTasks] },
          ],
          runResumed: { actions: resumedRun },
          tasksLeft: { actions: ['addBackgroundTasks', ...changedBackground, ...placedTasks] },
          backgroundTimeUp: {
            actions: ['endBackgroundSteps', ...changedBackground, ...placedTasks],
          },
          backgroundExtended: { actions: ['extendBackgroundTask', ...changedBackground] },
          'xstate.snapshot.*': [
            {
              guard: 'isFromStartingRun',
              actions: [
                'recordStartingRun',
                'joinRunsElsewhere',
                'holdWaitingRuns',
                ...placedTasks,
              ],
            },
            {
              guard: 'isRunChanged',
              actions: ['recordRunChange', 'joinRunsElsewhere', 'holdWaitingRuns', ...placedTasks],
            },
          ],
          messageClosed: { actions: 'closeMessage' },
          noteClosed: { actions: 'closeOldestNote' },
          stepRefused: { actions: 'forwardRefusal' },
          pageHidden: { actions: 'forwardToEveryRun' },
          retried: forwardedToShownRun,
          doneConfirmed: endedStep,
          stepSkipped: endedStep,
          taskSkipped: endedStep,
          paused: forwardedToShownRun,
          resumed: forwardedToShownRun,
          extended: forwardedToShownRun,
          stopConfirmed: forwardedToShownRun,
        },
      },
    },
  });
}
