import type { RoutineRunApis, RoutineRunClock } from './routine-run.domain';
import { emptyRunList } from './run-list.domain';
import { changedBackground, endedByHand, placedTasks } from './run-list-background-setup.helpers';
import {
  createBlockListSetup,
  endedBlocks,
  followedCalendar,
  toldRuns,
} from './run-list-blocks-setup.helpers';

const forwardedToShownRun = { actions: 'forwardToShownRun' } as const;

const endedStep = [
  { guard: 'isPressedAgain' },
  { actions: ['recordStepEnd', 'forwardToShownRun'] },
] as const;
const calendarFollowing = [...followedCalendar, 'holdWaitingRuns', ...placedTasks] as const;

const resumedRun = ['takeRuns', 'resumeRun', 'holdWaitingRuns', ...placedTasks] as const;

const followedDevice = [
  'followDevice',
  'recordBlocksElsewhere',
  'holdWaitingRuns',
  'endBackgroundSteps',
  'startBackgroundTimer',
  ...placedTasks,
  'confirmBlocks',
] as const;

const movedHere = [
  'followDevice',
  'dropEndedRuns',
  'takeRuns',
  'moveRunsHere',
  ...followedCalendar,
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
  return createBlockListSetup(apis, clock).createMachine({
    id: 'runList',
    context: ({ input }) => ({ ...input, ...emptyRunList }),
    initial: 'closed',
    states: {
      closed: {
        on: {
          opened: { target: 'restoring', actions: 'recordOpening' },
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
          itemsRead: { actions: 'recordItems' },
          runsRead: {
            target: 'open',
            actions: [
              'listSavedRuns',
              ...toldRuns,
              ...endedBlocks,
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
        entry: 'readItems',
        initial: 'settled',
        states: { settled: {}, moving: movingState },
        on: {
          closed: {
            target: 'closed',
            actions: ['stopBackgroundTimer', 'stopBlockTimer', 'stopItemsRead', 'closeRuns'],
          },
          itemsChanged: { actions: 'readItems' },
          itemsRead: { actions: ['recordItems', ...calendarFollowing] },
          blocksConfirmed: { actions: calendarFollowing },
          calendarDue: { actions: calendarFollowing },
          runsRead: [{ guard: 'isReadBeforeMove' }, { actions: followedDevice }],
          runHere: { guard: 'isShownElsewhere', target: '.moving', actions: 'keepRequest' },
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
          tasksLeft: {
            actions: [
              'addBackgroundTasks',
              'endBackgroundSteps',
              ...changedBackground,
              ...placedTasks,
            ],
          },
          backgroundTimeUp: {
            actions: ['endBackgroundSteps', ...changedBackground, ...placedTasks],
          },
          backgroundExtended: { actions: ['extendBackgroundTask', ...changedBackground] },
          backgroundDone: endedByHand,
          backgroundSkipped: endedByHand,
          backgroundTaskSkipped: endedByHand,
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
              actions: [
                'recordRunChange',
                ...endedBlocks,
                'joinRunsElsewhere',
                'holdWaitingRuns',
                ...placedTasks,
              ],
            },
          ],
          messageClosed: { actions: 'closeMessage' },
          noteClosed: { actions: 'closeOldestNote' },
          stepRefused: { actions: 'forwardRefusal' },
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
