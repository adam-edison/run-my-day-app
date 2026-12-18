import { assertEvent, assign, setup } from 'xstate';

import { toDayAndTimeHistory, toTimeZoneAt } from '../day-and-time/user-date.helpers';
import type {
  RoutineRunApis,
  RoutineRunClock,
  RoutineRunContext,
  RoutineRunMachineTypes,
  RoutineRunPieceInput,
  StepSave,
} from './routine-run.domain';
import { createRoutineRunRequests, toSaveNoteReason } from './routine-run-requests.helpers';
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
                on: { doneConfirmed: { target: 'advancing', actions: 'endStepByDone' } },
              },
              overtime: {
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
                },
              },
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

function toStepRefusalContents({ context, event }: RoutineRunPieceInput) {
  assertEvent(event, 'stepRefused');
  const step = context.steps.find(runStep => runStep.stepId === event.stepId);
  const reason = toSaveNoteReason(event.rejection);
  return step === undefined
    ? {}
    : { notes: [...context.notes, { stepTitle: step.stepTitle, reason }] };
}

function readFirstSave(context: RoutineRunContext): StepSave {
  const [save] = context.saves;

  if (save === undefined) {
    throw new Error('No step save is waiting');
  }

  return save;
}
