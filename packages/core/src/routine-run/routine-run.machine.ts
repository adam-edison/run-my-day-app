import { assign, sendParent, setup } from 'xstate';

import type { RoutineRunApis, RoutineRunClock, RoutineRunMachineTypes } from './routine-run.domain';
import {
  backgroundGuards,
  backgroundStepLeft,
  createBackgroundContents,
  waitingState,
} from './run-background.helpers';
import {
  createRunContents,
  createRunDelays,
  createRunGuards,
  endedAtTimeUp,
  endedCountdown,
  extendedStep,
  overtimeState,
  toFirstContents,
} from './routine-run-actions.helpers';
import { isRunGoing, keepingState, savingState } from './run-going.helpers';
import { createJoiningContents, createJoiningGuards, joiningState } from './run-joining.helpers';
import { innerRunStates } from './run-log-states.helpers';
import { pauseStates } from './run-pause.helpers';
import { createSkipContents, skipTransitions } from './run-skip.helpers';
import { innerRunContents } from './inner-run.helpers';
import { createRunWrites } from './run-writes.helpers';
import { toRunEndRecord, toRunStartRecord } from './routine-run-steps.helpers';
import {
  createRoutineRunRequests,
  toSaveRefusalContents,
  toStepRefusalContents,
} from './routine-run-requests.helpers';

export function createRoutineRunMachine(apis: RoutineRunApis, clock: RoutineRunClock) {
  const contents = {
    ...createRunContents(clock, apis.ids),
    ...createSkipContents(clock),
    ...createBackgroundContents(clock),
    ...innerRunContents,
    ...createJoiningContents(clock),
  };
  return setup({
    types: {} as RoutineRunMachineTypes,
    actors: createRoutineRunRequests(apis),
    delays: createRunDelays(clock),
    guards: { ...createRunGuards(clock), ...backgroundGuards, ...createJoiningGuards(clock) },
    actions: {
      ...createRunWrites(apis, clock),
      startRun: assign(contents.started),
      endStepAtTimeUp: assign(contents.endedAtTimeUp),
      endStepByDone: assign(contents.endedByDone),
      skipStep: assign(contents.stepSkipped),
      skipTask: assign(contents.taskSkipped),
      pauseStep: assign(contents.paused),
      resumeStep: assign(contents.resumed),
      extendStep: assign(contents.extended),
      stopStep: assign(contents.stopped),
      followInnerRuns: assign(contents.innerRunsFollowed),
      stopInnerRuns: assign(contents.innerRunsStopped),
      dropInnerRunRecord: assign(contents.innerRunRecorded),
      closeNote: assign(contents.noteClosed),
      handOverTask: sendParent(contents.taskHandedOver),
      leaveTask: assign(contents.taskLeft),
      placeTasks: assign(contents.tasksPlaced),
      joinTasks: assign(contents.tasksJoined),
      dropSentSave: assign(contents.saveSent),
      recordSaveRefusal: assign(toSaveRefusalContents),
      recordStepRefusal: assign(toStepRefusalContents),
    },
  }).createMachine({
    id: 'routineRun',
    context: ({ input }) => toFirstContents(input, clock),
    initial: 'opening',
    states: {
      opening: {
        always: [
          { guard: 'isRestored', target: 'active', actions: 'saveRun' },
          { target: 'loading' },
        ],
      },
      loading: {
        invoke: { src: 'loadContent', input: ({ context }) => context.source },
        on: {
          loaded: { target: 'active', actions: ['startRun', 'takeRuns', 'saveRun'] },
          loadRefused: 'notFound',
          loadFailed: 'loadFailed',
        },
      },
      loadFailed: { on: { retried: 'loading' } },
      notFound: {},
      active: {
        type: 'parallel',
        on: {
          stepRefused: { actions: 'recordStepRefusal' },
          noteClosed: { actions: 'closeNote' },
          pageHidden: { guard: isRunGoing, actions: 'saveRun' },
        },
        states: {
          run: {
            initial: 'advancing',
            on: {
              tasksPlaced: { guard: isRunGoing, actions: ['placeTasks', 'saveRun'] },
              stopConfirmed: {
                guard: isRunGoing,
                target: '.stopped',
                actions: ['stopStep', 'stopInnerRuns'],
              },
            },
            states: {
              advancing: {
                entry: 'followInnerRuns',
                always: [
                  backgroundStepLeft,
                  { guard: 'isWaitingForTask', target: 'waiting' },
                  { guard: 'isTaskStopped', target: 'stopped' },
                  { guard: 'isRunOver', target: 'complete' },
                  { guard: 'isPaused', target: 'paused' },
                  { target: 'running' },
                ],
              },
              running: {
                after: { stepTimeLeft: endedCountdown },
                on: {
                  doneConfirmed: { target: 'advancing', actions: ['endStepByDone', 'saveRun'] },
                  ...skipTransitions,
                  paused: [endedAtTimeUp, { target: 'paused', actions: ['pauseStep', 'saveRun'] }],
                  extended: extendedStep,
                },
              },
              overtime: overtimeState,
              waiting: waitingState,
              paused: {
                initial: 'starting',
                states: pauseStates,
                on: {
                  paused: [
                    endedAtTimeUp,
                    { target: 'paused', reenter: true, actions: ['pauseStep', 'saveRun'] },
                  ],
                  doneConfirmed: { target: 'advancing', actions: ['endStepByDone', 'saveRun'] },
                  ...skipTransitions,
                  resumed: { target: 'running', actions: ['resumeStep', 'saveRun'] },
                  extended: extendedStep,
                },
              },
              stopped: {},
              complete: {},
            },
          },
          logging: {
            initial: 'starting',
            states: {
              starting: {
                always: [
                  { guard: 'isStartRecorded', target: 'waitingForEnd' },
                  { target: 'recordingStart' },
                ],
              },
              recordingStart: {
                invoke: {
                  src: 'recordRunStart',
                  input: ({ context }) => toRunStartRecord(context),
                  onDone: 'waitingForEnd',
                },
              },
              ...innerRunStates,
              recordingEnd: {
                invoke: {
                  src: 'recordRunEnd',
                  input: ({ context }) => toRunEndRecord(context),
                  onDone: { target: 'recorded', actions: 'removeRun' },
                },
              },
              recorded: {},
            },
          },
          saving: savingState,
          keeping: keepingState,
          joining: joiningState,
        },
      },
    },
  });
}
