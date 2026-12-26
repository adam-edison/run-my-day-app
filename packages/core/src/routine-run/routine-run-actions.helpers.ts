import { assertEvent, or, stateIn } from 'xstate';

import { toDayAndTimeHistory, toTimeZoneAt } from '../day-and-time/user-date.helpers';
import type { RoutineRunApis, RoutineRunClock, RoutineRunPieceInput } from './routine-run.domain';
import {
  readNow,
  toCurrentRealSeconds,
  toEndedStepContents,
  toPauseTimeLeft,
  toStoppedStepContents,
  toTimeLeft,
} from './routine-run-steps.helpers';
import { writeRun } from './routine-run-requests.helpers';
import { toLooplessStepSaves, toRunSteps } from './run-plan.helpers';
import { toContextAfterPause, toPausedContents, toResumedContents } from './run-pause.helpers';
import { toExtendedContents } from './run-extension.helpers';
import { toCurrentEndsAt } from './run-time.helpers';
import { toRestoredContents, toSavedRun } from './saved-run.helpers';

export const isRunGoing = or([
  stateIn({ active: { run: 'running' } }),
  stateIn({ active: { run: 'overtime' } }),
  stateIn({ active: { run: 'paused' } }),
]);

export const isRunEnded = or([
  stateIn({ active: { run: 'complete' } }),
  stateIn({ active: { run: 'stopped' } }),
]);

const RUN_SAVE_MILLISECONDS = 30_000;
const LONGEST_TIMER_MILLISECONDS = 2_147_483_647;

export const requestedRun = { target: 'loading', actions: 'requestRun' } as const;

export const endedAtTimeUp = {
  guard: 'isTimeUp',
  target: 'advancing',
  actions: ['endStepAtTimeUp', 'saveRun'],
} as const;

export const endedCountdown = [
  { guard: 'hasTimeLeft', target: 'running', reenter: true },
  { guard: 'isWaitingForDone', target: 'overtime' },
  { target: 'advancing', actions: ['endStepAtTimeUp', 'saveRun'] },
] as const;

export const extendedStep = [
  endedAtTimeUp,
  { target: 'advancing', actions: ['extendStep', 'saveRun'] },
] as const;

export const overtimeState = {
  on: {
    doneConfirmed: { target: 'advancing', actions: ['endStepByDone', 'saveRun'] },
    paused: { target: 'paused', actions: ['pauseStep', 'saveRun'] },
    extended: extendedStep,
  },
} as const;

export const pauseStates = {
  starting: { always: [{ guard: 'isPauseTimed', target: 'timed' }, { target: 'untimed' }] },
  timed: {
    after: {
      pauseTimeLeft: {
        target: '#routineRun.active.run.running',
        actions: ['resumeStep', 'saveRun'],
      },
    },
  },
  untimed: {},
} as const;

export const emptyRunContents = {
  runId: '',
  routineId: '',
  routineName: '',
  timeZone: '',
  steps: [],
  currentIndex: 0,
  currentStartedAt: 0,
  pausedAt: null,
  pauseSeconds: null,
  pausedMilliseconds: 0,
  extendedMilliseconds: 0,
  runStartedAt: '',
  stepRuns: [],
  pauseChanges: [],
  extensions: [],
  saves: [],
  notes: [],
  isRunRequested: false,
  isRestored: false,
};

export function createRunDelays(clock: RoutineRunClock) {
  return {
    stepTimeLeft: ({ context }: RoutineRunPieceInput) => {
      const timeLeft = toTimeLeft(context, clock);
      return Math.min(timeLeft, LONGEST_TIMER_MILLISECONDS);
    },
    pauseTimeLeft: ({ context }: RoutineRunPieceInput) => toPauseTimeLeft(context, clock),
    runSaveInterval: RUN_SAVE_MILLISECONDS,
  };
}

export function createRunGuards(clock: RoutineRunClock) {
  return {
    isRunRequested: ({ context }: RoutineRunPieceInput) => context.isRunRequested,
    isRestored: ({ context }: RoutineRunPieceInput) => context.isRestored,
    isPaused: ({ context }: RoutineRunPieceInput) => context.pausedAt !== null,
    isPauseTimed: ({ context }: RoutineRunPieceInput) => context.pauseSeconds !== null,
    isRunOver: ({ context }: RoutineRunPieceInput) => context.currentIndex >= context.steps.length,
    hasSaveWaiting: ({ context }: RoutineRunPieceInput) => context.saves.length > 0,
    hasTimeLeft: ({ context }: RoutineRunPieceInput) => toTimeLeft(context, clock) > 0,
    isWaitingForDone: ({ context }: RoutineRunPieceInput) =>
      context.steps[context.currentIndex]?.waitForDone === true,
    isTimeUp: ({ context }: RoutineRunPieceInput) => {
      const now = readNow(clock);
      const played = toContextAfterPause(context, now);
      return (
        played.pausedAt === null &&
        played.steps[played.currentIndex]?.waitForDone === false &&
        toTimeLeft(played, clock) === 0
      );
    },
  };
}

export function createRunContents(clock: RoutineRunClock) {
  return {
    requested: ({ event }: RoutineRunPieceInput) => {
      assertEvent(event, 'runRequested');
      return { routineId: event.routineId, runId: event.runId, isRunRequested: true, notes: [] };
    },
    restored: ({ event }: RoutineRunPieceInput) => {
      assertEvent(event, 'restored');
      const now = readNow(clock);
      return toRestoredContents(event.run, now);
    },
    started: (input: RoutineRunPieceInput) => {
      const now = clock.now();
      return toStartedContents(input, now);
    },
    endedAtTimeUp: ({ context }: RoutineRunPieceInput) => {
      const now = readNow(clock);
      const played = toContextAfterPause(context, now);
      const endedAt = toCurrentEndsAt(played);
      const realSeconds = toCurrentRealSeconds(played, endedAt);
      return toEndedStepContents(played, realSeconds, endedAt);
    },
    endedByDone: ({ context }: RoutineRunPieceInput) => {
      const now = readNow(clock);
      const played = toContextAfterPause(context, now);
      const realSeconds = toCurrentRealSeconds(played, now);
      const { pauseChanges } = toResumedContents(played, now);
      return toEndedStepContents({ ...played, pauseChanges }, realSeconds, now);
    },
    paused: ({ context, event }: RoutineRunPieceInput) => {
      assertEvent(event, 'paused');
      const now = readNow(clock);
      const played = toContextAfterPause(context, now);
      return toPausedContents(played, now, event.lengthSeconds ?? null);
    },
    resumed: ({ context }: RoutineRunPieceInput) => {
      const now = readNow(clock);
      const played = toContextAfterPause(context, now);
      return toResumedContents(played, now);
    },
    extended: ({ context, event }: RoutineRunPieceInput) => {
      assertEvent(event, 'extended');
      const now = readNow(clock);
      const played = toContextAfterPause(context, now);
      return toExtendedContents(played, now, event.addedSeconds);
    },
    stopped: ({ context }: RoutineRunPieceInput) => {
      const now = readNow(clock);
      const played = toContextAfterPause(context, now);
      return toStoppedStepContents(played, now);
    },
    noteClosed: ({ context }: RoutineRunPieceInput) => ({ notes: context.notes.slice(1) }),
    saveSent: ({ context }: RoutineRunPieceInput) => ({ saves: context.saves.slice(1) }),
  };
}

export function createRunWrites({ runStore }: RoutineRunApis, clock: RoutineRunClock) {
  return {
    saveRun: ({ context }: RoutineRunPieceInput) => {
      const now = readNow(clock);
      const run = toSavedRun(context, now);
      writeRun(() => runStore.saveRun(run));
    },
    removeRun: ({ context }: RoutineRunPieceInput) => {
      writeRun(() => runStore.removeRun(context.runId));
    },
  };
}

function toStartedContents({ context, event }: RoutineRunPieceInput, now: Date) {
  assertEvent(event, 'loaded');
  const moment = now.toISOString();
  const history = toDayAndTimeHistory(event.dayAndTimeHistory, context.deviceTimeZone);
  return {
    ...emptyRunContents,
    runId: context.runId,
    routineId: context.routineId,
    routineName: event.routine.name,
    timeZone: toTimeZoneAt(history, moment),
    steps: toRunSteps(event.routine, history, moment),
    saves: toLooplessStepSaves(event.routine, history, moment),
    currentStartedAt: now.getTime(),
    runStartedAt: moment,
  };
}
