import { assertEvent, assign, setup } from 'xstate';

import { toDayAndTimeHistory } from '../day-and-time/user-date.helpers';
import { toRetryDelay } from '../editor/editor-regions.helpers';
import type {
  RoutineRunApis,
  RoutineRunClock,
  RoutineRunContext,
  RoutineRunMachineTypes,
  RoutineRunPieceInput,
  StepSave,
} from './routine-run.domain';
import { createRoutineRunRequests } from './routine-run-requests.helpers';
import { toRunSteps } from './run-plan.helpers';
import { toCurrentEndsAt, toRealSeconds } from './run-time.helpers';

export function createRoutineRunMachine(apis: RoutineRunApis, clock: RoutineRunClock) {
  return setup({
    types: {} as RoutineRunMachineTypes,
    actors: createRoutineRunRequests(apis),
    delays: {
      stepTimeLeft: ({ context }) => toTimeLeft(context, clock),
      retryDelay: toRetryDelay,
    },
    guards: {
      isRunOver: ({ context }) => context.currentIndex >= context.steps.length,
      hasSaveWaiting: ({ context }) => context.saves.length > 0,
    },
    actions: {
      startRun: assign(({ context, event }) => {
        assertEvent(event, 'loaded');
        const now = clock.now();
        const moment = now.toISOString();
        const history = toDayAndTimeHistory(event.dayAndTimeHistory, context.deviceTimeZone);
        const steps = toRunSteps(event.routine, history, moment);
        return { routineName: event.routine.name, steps, currentStartedAt: now.getTime() };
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
      dropSentSave: assign(({ context }) => ({ saves: context.saves.slice(1), retryCount: 0 })),
      recordSaveRefusal: assign(toSaveRefusalContents),
      countRetry: assign(({ context }) => ({ retryCount: context.retryCount + 1 })),
    },
  }).createMachine({
    context: ({ input }) => ({
      ...input,
      routineName: '',
      steps: [],
      currentIndex: 0,
      currentStartedAt: 0,
      saves: [],
      notes: [],
      retryCount: 0,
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
        states: {
          run: {
            initial: 'advancing',
            states: {
              advancing: {
                always: [{ guard: 'isRunOver', target: 'complete' }, { target: 'running' }],
              },
              running: {
                after: { stepTimeLeft: { target: 'advancing', actions: 'endStepAtTimeUp' } },
                on: { doneConfirmed: { target: 'advancing', actions: 'endStepByDone' } },
              },
              complete: {},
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
                  saveUnconfirmed: 'retrying',
                },
              },
              retrying: { after: { retryDelay: 'sending' }, exit: 'countRetry' },
            },
          },
        },
      },
    },
  });
}

function readNow(clock: RoutineRunClock): number {
  const now = clock.now();
  return now.getTime();
}

function toTimeLeft(context: RoutineRunContext, clock: RoutineRunClock): number {
  const endsAt = toCurrentEndsAt(context);
  return Math.max(0, endsAt - readNow(clock));
}

function toEndedStepContents(context: RoutineRunContext, realSeconds: number, endedAt: number) {
  const step = context.steps[context.currentIndex];

  if (step === undefined) {
    return {};
  }

  const save: StepSave = {
    request: { id: step.taskId, stepId: step.stepId, timeSpentSeconds: realSeconds },
    stepTitle: step.stepTitle,
  };
  return {
    currentIndex: context.currentIndex + 1,
    currentStartedAt: endedAt,
    saves: [...context.saves, save],
  };
}

function toSaveRefusalContents({ context, event }: RoutineRunPieceInput) {
  assertEvent(event, 'saveRefused');
  const stepTitle = readFirstSave(context).stepTitle;
  return { notes: [...context.notes, { stepTitle, reason: event.reason }] };
}

function readFirstSave(context: RoutineRunContext): StepSave {
  const [save] = context.saves;

  if (save === undefined) {
    throw new Error('No step save is waiting');
  }

  return save;
}
