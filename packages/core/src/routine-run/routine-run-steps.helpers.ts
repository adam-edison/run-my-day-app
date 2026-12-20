import { assertEvent } from 'xstate';

import type {
  RoutineRunClock,
  RoutineRunContext,
  RoutineRunPieceInput,
  StepSave,
  StepStretch,
} from './routine-run.domain';
import type { RunEndRecord, RunStartRecord, StepRunRecord } from './run-record.domain';
import { toCurrentEndsAt, toRealSeconds } from './run-time.helpers';

export function readNow(clock: RoutineRunClock): number {
  const now = clock.now();
  return now.getTime();
}

export function toTimeLeft(context: RoutineRunContext, clock: RoutineRunClock): number {
  const endsAt = toCurrentEndsAt(context);
  return Math.max(0, endsAt - readNow(clock));
}

export function toCurrentStretchSeconds(context: RoutineRunContext, now: number): number {
  const { currentStartedAt, pausedAt, pausedMilliseconds } = context;
  const playedUntil = pausedAt ?? now;
  return toRealSeconds(playedUntil - currentStartedAt - pausedMilliseconds);
}

export function toResumedContents(context: RoutineRunContext, now: number) {
  const pausedAt = context.pausedAt ?? now;
  return { pausedAt: null, pausedMilliseconds: context.pausedMilliseconds + now - pausedAt };
}

export function toEndedStepContents(
  context: RoutineRunContext,
  realSeconds: number,
  endedAt: number
) {
  const ended = toStretchContents(context, { outcome: 'done', realSeconds, endedAt });
  return { ...ended, currentIndex: context.currentIndex + 1 };
}

export function toStoppedStepContents(context: RoutineRunContext, now: number) {
  const realSeconds = toCurrentStretchSeconds(context, now);
  return toStretchContents(context, { outcome: 'interrupted', realSeconds, endedAt: now });
}

export function toRunStartRecord(context: RoutineRunContext): RunStartRecord {
  const { runId, routineId, routineName, runStartedAt } = context;
  return { runId, routineId, routineName, startedAt: runStartedAt };
}

export function toRunEndRecord(
  context: RoutineRunContext,
  outcome: RunEndRecord['outcome']
): RunEndRecord {
  const { runId, routineId, routineName, stepRuns } = context;
  const endedAt = new Date(context.currentStartedAt).toISOString();
  return { runId, routineId, routineName, endedAt, outcome, stepRuns };
}

export function toSaveRefusalContents({ context, event }: RoutineRunPieceInput) {
  assertEvent(event, 'saveRefused');
  const { stepTitle } = readFirstSave(context);
  return { notes: [...context.notes, { stepTitle, reason: event.reason }] };
}

export function readFirstSave(context: RoutineRunContext): StepSave {
  const [save] = context.saves;

  if (save === undefined) {
    throw new Error('No step save is waiting');
  }

  return save;
}

function toStretchContents(
  context: RoutineRunContext,
  { outcome, realSeconds, endedAt }: StepStretch
) {
  const step = context.steps[context.currentIndex];

  if (step === undefined) {
    return {};
  }

  const { taskId, stepId, stepTitle, estimateSeconds, elapsedSeconds } = step;
  const save: StepSave = {
    type: outcome === 'done' ? 'markStepDone' : 'interruptStep',
    request: { id: taskId, stepId, timeSpentSeconds: elapsedSeconds + realSeconds },
    stepTitle,
  };
  const startedAt = new Date(context.currentStartedAt).toISOString();
  const stepRun: StepRunRecord = {
    taskId,
    stepId,
    startedAt,
    estimateSeconds,
    realSeconds,
    outcome,
  };
  return {
    currentStartedAt: endedAt,
    pausedAt: null,
    pausedMilliseconds: 0,
    stepRuns: [...context.stepRuns, stepRun],
    saves: [...context.saves, save],
  };
}
