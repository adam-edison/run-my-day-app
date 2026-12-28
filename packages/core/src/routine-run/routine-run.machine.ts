import { assign, setup } from 'xstate';

import type { RoutineRunApis, RoutineRunClock, RoutineRunMachineTypes } from './routine-run.domain';
import {
  createRunContents,
  createRunDelays,
  createRunGuards,
  createRunWrites,
  endedAtTimeUp,
  endedCountdown,
  extendedStep,
  overtimeState,
  toFirstContents,
} from './routine-run-actions.helpers';
import { innerRunStates, isRunGoing } from './run-log-states.helpers';
import { pauseStates } from './run-pause.helpers';
import { createSkipContents, skipTransitions } from './run-skip.helpers';
import { toFollowedInnerRuns, toStoppedInnerRuns } from './inner-run.helpers';
import { readFirstSave, toRunEndRecord, toRunStartRecord } from './routine-run-steps.helpers';
import {
  createRoutineRunRequests,
  toSaveRefusalContents,
  toStepRefusalContents,
} from './routine-run-requests.helpers';

export function createRoutineRunMachine(apis: RoutineRunApis, clock: RoutineRunClock) {
  const contents = { ...createRunContents(clock, apis.ids), ...createSkipContents(clock) };
  return setup({
    types: {} as RoutineRunMachineTypes,
    actors: createRoutineRunRequests(apis),
    delays: createRunDelays(clock),
    guards: createRunGuards(clock),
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
      followInnerRuns: assign(({ context }) => toFollowedInnerRuns(context)),
      stopInnerRuns: assign(({ context }) => toStoppedInnerRuns(context)),
      dropInnerRunRecord: assign(({ context }) => ({
        innerRunRecords: context.innerRunRecords.slice(1),
      })),
      closeNote: assign(contents.noteClosed),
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
        invoke: { src: 'loadRoutine', input: ({ context }) => context.routineId },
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
                  { guard: 'isRestored', target: 'waitingForEnd' },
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
          saving: {
            initial: 'idle',
            states: {
              idle: { always: { guard: 'hasSaveWaiting', target: 'sending' } },
              sending: {
                invoke: { src: 'saveStep', input: ({ context }) => readFirstSave(context) },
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
          },
          keeping: {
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
          },
        },
      },
    },
  });
}
