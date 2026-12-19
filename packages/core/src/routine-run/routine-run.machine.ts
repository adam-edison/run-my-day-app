import { assertEvent, assign, setup, stateIn } from 'xstate';

import { toDayAndTimeHistory, toTimeZoneAt } from '../day-and-time/user-date.helpers';
import type { RoutineRunApis, RoutineRunClock, RoutineRunMachineTypes } from './routine-run.domain';
import {
  readFirstInterrupt,
  readFirstSave,
  readNow,
  toCurrentStepEstimate,
  toEndedStepContents,
  toInterruptRefusalContents,
  toRunEndRecord,
  toRunStartRecord,
  toSaveRefusalContents,
  toStopContents,
  toTimeLeft,
} from './routine-run-machine.helpers';
import { createRoutineRunRequests, toStepRefusalContents } from './routine-run-requests.helpers';
import { toRunSteps } from './run-plan.helpers';
import { toCurrentEndsAt, toRealSeconds } from './run-time.helpers';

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
      isWaitingForDone: ({ context }) => {
        const step = context.steps[context.currentIndex];
        return step?.waitForDone === true || step?.estimateSeconds === 0;
      },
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
          pausedLeft: null,
        };
      }),
      endStepAtTimeUp: assign(({ context }) => {
        const step = context.steps[context.currentIndex];
        const realSeconds = step?.estimateSeconds ?? 0;
        const endsAt = toCurrentEndsAt(context);
        return toEndedStepContents(context, realSeconds, endsAt);
      }),
      endStepByDone: assign(({ context }) => {
        const now = readNow(clock);
        const realSeconds = toRealSeconds(now - context.currentStartedAt);
        return toEndedStepContents(context, realSeconds, now);
      }),
      pauseRun: assign(({ context }) => ({
        pausedLeft: Math.max(0, toCurrentEndsAt(context) - readNow(clock)),
      })),
      resumeRun: assign(({ context }) => {
        const left = context.pausedLeft ?? 0;
        const startedAt = readNow(clock) - (toCurrentStepEstimate(context) * 1000 - left);
        return { pausedLeft: null, currentStartedAt: startedAt };
      }),
      stopRun: assign(({ context }) => toStopContents(context, clock)),
      dropSentSave: assign(({ context }) => ({ saves: context.saves.slice(1) })),
      dropSentInterrupt: assign(({ context }) => ({ interrupts: context.interrupts.slice(1) })),
      recordSaveRefusal: assign(toSaveRefusalContents),
      recordInterruptRefusal: assign(toInterruptRefusalContents),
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
      runStartedAt: '',
      stepRuns: [],
      pausedLeft: null,
      saves: [],
      interrupts: [],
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
                  pauseToggled: { target: 'paused', actions: 'pauseRun' },
                },
              },
              paused: {
                on: {
                  pauseToggled: { target: 'running', actions: 'resumeRun' },
                  stopConfirmed: { target: 'stopping', actions: 'stopRun' },
                },
              },
              stopping: {
                invoke: {
                  src: 'interruptStep',
                  input: ({ context }) => readFirstInterrupt(context),
                },
                on: {
                  interrupted: { target: 'stopped', actions: 'dropSentInterrupt' },
                  interruptRefused: {
                    target: 'stopped',
                    actions: ['recordInterruptRefusal', 'dropSentInterrupt'],
                  },
                },
              },
              stopped: {},
              overtime: {
                on: {
                  doneConfirmed: { target: 'advancing', actions: 'endStepByDone' },
                  pauseToggled: { target: 'paused', actions: 'pauseRun' },
                },
              },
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
                always: { guard: stateIn({ active: { run: 'complete' } }), target: 'recordingEnd' },
              },
              recordingEnd: {
                invoke: { src: 'recordRunEnd', input: ({ context }) => toRunEndRecord(context) },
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
