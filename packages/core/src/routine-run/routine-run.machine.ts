import { assign, raise, sendParent, setup } from 'xstate';

import type { RoutineRunApis, RoutineRunClock, RoutineRunMachineTypes } from './routine-run.domain';
import { backgroundGuards, createBackgroundContents, waitingState } from './run-background.helpers';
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
import { isRunGoing } from './run-going.helpers';
import { innerRunStates } from './run-log-states.helpers';
import { pauseStates } from './run-pause.helpers';
import { createSkipContents, skipTransitions } from './run-skip.helpers';
import { calendarGuards, createCalendarContents } from './run-calendar.helpers';
import { catchUpContents, createCatchUpGuards, resumedLater } from './run-catch-up.helpers';
import { advancingState, runTransitions } from './run-transitions.helpers';
import { toRunEndRecord, toRunStartRecord } from './run-record.helpers';
import { innerRunContents } from './inner-run.helpers';
import { readFirstSave } from './routine-run-steps.helpers';
import { createRunWrites } from './run-writes.helpers';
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
    ...createCalendarContents(clock, apis.ids),
    ...catchUpContents,
    ...innerRunContents,
  };
  return setup({
    types: {} as RoutineRunMachineTypes,
    actors: createRoutineRunRequests(apis),
    delays: createRunDelays(clock),
    guards: {
      ...createRunGuards(clock),
      ...backgroundGuards,
      ...calendarGuards,
      ...createCatchUpGuards(clock),
    },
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
      followCalendar: assign(contents.calendarFollowed),
      planSteps: assign(contents.stepsPlanned),
      startStep: assign(contents.stepStarted),
      followBlockEnd: assign(contents.blockEndFollowed),
      endBlock: assign(contents.blockEnded),
      pauseAsPlanned: assign(contents.pausedAsPlanned),
      dropPausePlan: assign(contents.pausePlanDropped),
      raiseResumed: raise({ type: 'resumed' }),
      followResume: assign(contents.waitingResumed),
      followInnerRuns: assign(contents.innerRunsFollowed),
      stopInnerRuns: assign(contents.innerRunsStopped),
      dropInnerRunRecord: assign(contents.innerRunRecorded),
      closeNote: assign(contents.noteClosed),
      handOverTask: sendParent(contents.taskHandedOver),
      leaveTask: assign(contents.taskLeft),
      placeTasks: assign(contents.tasksPlaced),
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
        },
        states: {
          run: {
            initial: 'advancing',
            on: runTransitions,
            states: {
              advancing: advancingState,
              running: {
                after: { stepTimeLeft: endedCountdown },
                on: {
                  doneConfirmed: { target: 'advancing', actions: ['endStepByDone', 'saveRun'] },
                  ...skipTransitions,
                  paused: [endedAtTimeUp, { target: 'paused', actions: ['pauseStep', 'saveRun'] }],
                  resumed: resumedLater,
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
                  resumed: { target: 'advancing', actions: ['resumeStep', 'saveRun'] },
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
        },
      },
    },
  });
}
