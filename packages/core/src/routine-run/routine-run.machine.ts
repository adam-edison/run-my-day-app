import { assertEvent, assign, setup, stateIn } from 'xstate';

import { toDayAndTimeHistory, toTimeZoneAt } from '../day-and-time/user-date.helpers';
import type { RoutineRunApis, RoutineRunClock, RoutineRunMachineTypes } from './routine-run.domain';
import {
  readFirstSave,
  readNow,
  toCurrentStretchSeconds,
  toEndedStepContents,
  toResumedContents,
  toRunEndRecord,
  toRunStartRecord,
  toSaveRefusalContents,
  toStoppedStepContents,
  toTimeLeft,
} from './routine-run-steps.helpers';
import { createRoutineRunRequests, toStepRefusalContents } from './routine-run-requests.helpers';
import { toRunSteps } from './run-plan.helpers';
import { toCurrentEndsAt, toSecondsLeft } from './run-time.helpers';

export function createRoutineRunMachine(apis: RoutineRunApis, clock: RoutineRunClock) {
  return setup({
    types: {} as RoutineRunMachineTypes,
    actors: createRoutineRunRequests(apis),
    delays: {
      stepTimeLeft: ({ context }) => toTimeLeft(context, clock),
    },
    guards: {
      isRunOver: ({ context }) => context.currentIndex >= context.steps.length,
      hasSaveWaiting: ({ context }) => context.saves.length > 0,
      isWaitingForDone: ({ context }) => context.steps[context.currentIndex]?.waitForDone === true,
    },
    actions: {
      startRun: assign(({ context, event }) => {
        assertEvent(event, 'loaded');
        const now = clock.now();
        const moment = now.toISOString();
        const history = toDayAndTimeHistory(event.dayAndTimeHistory, context.deviceTimeZone);
        const steps = toRunSteps(event.routine, history, moment);
        const timeZone = toTimeZoneAt(history, moment);
        return {
          routineName: event.routine.name,
          timeZone,
          steps,
          currentStartedAt: now.getTime(),
          runStartedAt: moment,
        };
      }),
      endStepAtTimeUp: assign(({ context }) => {
        const step = context.steps[context.currentIndex];
        const leftSeconds = step === undefined ? 0 : toSecondsLeft(step);
        const realSeconds = Math.max(1, leftSeconds);
        const endsAt = toCurrentEndsAt(context);
        const endedAt = Math.max(context.currentStartedAt, endsAt);
        return toEndedStepContents(context, realSeconds, endedAt);
      }),
      endStepByDone: assign(({ context }) => {
        const now = readNow(clock);
        const realSeconds = toCurrentStretchSeconds(context, now);
        return toEndedStepContents(context, realSeconds, now);
      }),
      pauseStep: assign(() => ({ pausedAt: readNow(clock) })),
      resumeStep: assign(({ context }) => {
        const now = readNow(clock);
        return toResumedContents(context, now);
      }),
      stopStep: assign(({ context }) => {
        const now = readNow(clock);
        return toStoppedStepContents(context, now);
      }),
      dropSentSave: assign(({ context }) => ({ saves: context.saves.slice(1) })),
      recordSaveRefusal: assign(toSaveRefusalContents),
      recordStepRefusal: assign(toStepRefusalContents),
    },
  }).createMachine({
    context: ({ input }) => ({
      ...input,
      routineName: '',
      timeZone: '',
      steps: [],
      currentIndex: 0,
      currentStartedAt: 0,
      pausedAt: null,
      pausedMilliseconds: 0,
      runStartedAt: '',
      stepRuns: [],
      saves: [],
      notes: [],
    }),
    initial: 'loading',
    states: {
      loading: {
        invoke: { src: 'loadRoutine', input: ({ context }) => context.routineId },
        on: {
          loaded: { target: 'active', actions: 'startRun' },
          loadRefused: 'notFound',
          loadFailed: 'loadFailed',
        },
      },
      loadFailed: { on: { retried: 'loading' } },
      notFound: {},
      active: {
        type: 'parallel',
        on: { stepRefused: { actions: 'recordStepRefusal' } },
        states: {
          run: {
            initial: 'advancing',
            states: {
              advancing: {
                always: [{ guard: 'isRunOver', target: 'complete' }, { target: 'running' }],
              },
              running: {
                after: {
                  stepTimeLeft: [
                    { guard: 'isWaitingForDone', target: 'overtime' },
                    { target: 'advancing', actions: 'endStepAtTimeUp' },
                  ],
                },
                on: {
                  doneConfirmed: { target: 'advancing', actions: 'endStepByDone' },
                  paused: { target: 'paused', actions: 'pauseStep' },
                },
              },
              overtime: {
                on: {
                  doneConfirmed: { target: 'advancing', actions: 'endStepByDone' },
                  paused: { target: 'paused', actions: 'pauseStep' },
                },
              },
              paused: {
                on: {
                  doneConfirmed: { target: 'advancing', actions: 'endStepByDone' },
                  resumed: { target: 'running', actions: 'resumeStep' },
                  stopConfirmed: { target: 'stopped', actions: 'stopStep' },
                },
              },
              stopped: {},
              complete: {},
            },
          },
          logging: {
            initial: 'recordingStart',
            states: {
              recordingStart: {
                invoke: {
                  src: 'recordRunStart',
                  input: ({ context }) => toRunStartRecord(context),
                  onDone: 'waitingForEnd',
                },
              },
              waitingForEnd: {
                always: [
                  { guard: stateIn({ active: { run: 'complete' } }), target: 'recordingComplete' },
                  { guard: stateIn({ active: { run: 'stopped' } }), target: 'recordingIncomplete' },
                ],
              },
              recordingComplete: {
                invoke: {
                  src: 'recordRunEnd',
                  input: ({ context }) => toRunEndRecord(context, 'complete'),
                },
              },
              recordingIncomplete: {
                invoke: {
                  src: 'recordRunEnd',
                  input: ({ context }) => toRunEndRecord(context, 'incomplete'),
                },
              },
            },
          },
          saving: {
            initial: 'idle',
            states: {
              idle: { always: { guard: 'hasSaveWaiting', target: 'sending' } },
              sending: {
                invoke: { src: 'saveStep', input: ({ context }) => readFirstSave(context) },
                on: {
                  saved: { target: 'idle', actions: 'dropSentSave' },
                  saveRefused: { target: 'idle', actions: ['recordSaveRefusal', 'dropSentSave'] },
                },
              },
            },
          },
        },
      },
    },
  });
}
