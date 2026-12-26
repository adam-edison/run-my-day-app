import { assign, setup } from 'xstate';

import type { RoutineRunApis, RoutineRunClock, RoutineRunMachineTypes } from './routine-run.domain';
import {
  createRunContents,
  createRunDelays,
  createRunGuards,
  createRunWrites,
  emptyRunContents,
  isRunEnded,
  isRunGoing,
  pauseStates,
  requestedRun,
} from './routine-run-actions.helpers';
import { readFirstSave, toRunEndRecord, toRunStartRecord } from './routine-run-steps.helpers';
import {
  createRoutineRunRequests,
  toSaveRefusalContents,
  toStepRefusalContents,
} from './routine-run-requests.helpers';

export function createRoutineRunMachine(apis: RoutineRunApis, clock: RoutineRunClock) {
  const contents = createRunContents(clock);
  return setup({
    types: {} as RoutineRunMachineTypes,
    actors: createRoutineRunRequests(apis),
    delays: createRunDelays(clock),
    guards: createRunGuards(clock),
    actions: {
      ...createRunWrites(apis, clock),
      requestRun: assign(contents.requested),
      restoreRun: assign(contents.restored),
      startRun: assign(contents.started),
      endStepAtTimeUp: assign(contents.endedAtTimeUp),
      endStepByDone: assign(contents.endedByDone),
      pauseStep: assign(contents.paused),
      resumeStep: assign(contents.resumed),
      stopStep: assign(contents.stopped),
      closeNote: assign(contents.noteClosed),
      dropSentSave: assign(contents.saveSent),
      recordSaveRefusal: assign(toSaveRefusalContents),
      recordStepRefusal: assign(toStepRefusalContents),
    },
  }).createMachine({
    id: 'routineRun',
    context: ({ input }) => ({ ...input, ...emptyRunContents }),
    initial: 'closed',
    on: {
      closed: [{ guard: isRunGoing, target: '.closed', actions: 'saveRun' }, { target: '.closed' }],
    },
    states: {
      closed: { on: { opened: 'restoring', runRequested: { actions: 'requestRun' } } },
      restoring: {
        invoke: { src: 'readSavedRun' },
        on: {
          runRequested: { actions: 'requestRun' },
          restored: { target: 'active', actions: ['restoreRun', 'saveRun'] },
          nothingSaved: [{ guard: 'isRunRequested', target: 'loading' }, { target: 'idle' }],
        },
      },
      idle: { on: { runRequested: requestedRun } },
      loading: {
        invoke: { src: 'loadRoutine', input: ({ context }) => context.routineId },
        on: {
          loaded: { target: 'active', actions: ['startRun', 'saveRun'] },
          loadRefused: 'notFound',
          loadFailed: 'loadFailed',
        },
      },
      loadFailed: { on: { retried: 'loading', runRequested: requestedRun } },
      notFound: { on: { runRequested: requestedRun } },
      active: {
        type: 'parallel',
        on: {
          stepRefused: { actions: 'recordStepRefusal' },
          noteClosed: { actions: 'closeNote' },
          pageHidden: { guard: isRunGoing, actions: 'saveRun' },
          runRequested: { ...requestedRun, guard: isRunEnded },
        },
        states: {
          run: {
            initial: 'advancing',
            states: {
              advancing: {
                always: [
                  { guard: 'isRunOver', target: 'complete' },
                  { guard: 'isPaused', target: 'paused' },
                  { target: 'running' },
                ],
              },
              running: {
                after: {
                  stepTimeLeft: [
                    { guard: 'isWaitingForDone', target: 'overtime' },
                    { target: 'advancing', actions: ['endStepAtTimeUp', 'saveRun'] },
                  ],
                },
                on: {
                  doneConfirmed: { target: 'advancing', actions: ['endStepByDone', 'saveRun'] },
                  paused: [
                    {
                      guard: 'isTimeUp',
                      target: 'advancing',
                      actions: ['endStepAtTimeUp', 'saveRun'],
                    },
                    { target: 'paused', actions: ['pauseStep', 'saveRun'] },
                  ],
                },
              },
              overtime: {
                on: {
                  doneConfirmed: { target: 'advancing', actions: ['endStepByDone', 'saveRun'] },
                  paused: { target: 'paused', actions: ['pauseStep', 'saveRun'] },
                },
              },
              paused: {
                initial: 'starting',
                states: pauseStates,
                on: {
                  paused: { target: 'paused', reenter: true, actions: ['pauseStep', 'saveRun'] },
                  doneConfirmed: { target: 'advancing', actions: ['endStepByDone', 'saveRun'] },
                  resumed: { target: 'running', actions: ['resumeStep', 'saveRun'] },
                  stopConfirmed: { target: 'stopped', actions: 'stopStep' },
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
              waitingForEnd: {
                always: { guard: isRunEnded, target: 'recordingEnd' },
              },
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
