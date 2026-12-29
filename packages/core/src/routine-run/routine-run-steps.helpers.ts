import type { RunLoop } from '../task/task-request.domain';
import type { RoutineRunClock, RoutineRunContext, StepEnd } from './routine-run.domain';
import type { RunStep, StepSave } from './saved-run.domain';
import { toPauseEndsAt } from './run-pause.helpers';
import type { RunEndRecord, RunFields, RunStartRecord } from './run-record.domain';
import { toCurrentEndsAt, toRealSeconds } from './run-time.helpers';

export function readNow(clock: RoutineRunClock): number {
  const now = clock.now();
  return now.getTime();
}

export function toTimeLeft(context: RoutineRunContext, clock: RoutineRunClock): number {
  const endsAt = toCurrentEndsAt(context);
  return Math.max(0, endsAt - readNow(clock));
}

export function toCurrentRealSeconds(context: RoutineRunContext, now: number): number {
  const { currentStartedAt, pausedAt, pausedMilliseconds } = context;
  const playedUntil = pausedAt ?? now;
  return toRealSeconds(playedUntil - currentStartedAt - pausedMilliseconds);
}

export function toPauseTimeLeft(context: RoutineRunContext, clock: RoutineRunClock): number {
  const endsAt = toPauseEndsAt(context);
  return Math.max(0, endsAt - readNow(clock));
}

export function toEndedStepContents(
  context: RoutineRunContext,
  realSeconds: number,
  endedAt: number
) {
  const { steps, currentIndex, saves } = context;
  const step = steps[currentIndex];

  if (step === undefined) {
    return {};
  }

  const { taskId, stepId, stepTitle } = step;
  const run = toRunLoop(step, context);
  const request = { id: taskId, stepId, timeSpentSeconds: realSeconds, run };
  return {
    ...toStepRunContents(context, { outcome: 'done', realSeconds, endedAt }),
    currentIndex: currentIndex + 1,
    saves: [...saves, { request, stepTitle }],
  };
}

export function toStoppedStepContents(context: RoutineRunContext, now: number) {
  const realSeconds = toCurrentRealSeconds(context, now);
  return toStepRunContents(context, { outcome: 'interrupted', realSeconds, endedAt: now });
}

export function toRunStartRecord(context: RoutineRunContext): RunStartRecord {
  return { ...toRunFields(context), startedAt: context.runStartedAt };
}

export function toRunEndRecord(context: RoutineRunContext): RunEndRecord {
  const { steps, currentIndex, stepRuns, pauseChanges, extensions } = context;
  const outcome = currentIndex < steps.length ? 'incomplete' : 'complete';
  const endedAt = new Date(context.currentStartedAt).toISOString();
  return { ...toRunFields(context), endedAt, outcome, stepRuns, pauseChanges, extensions };
}

export function readFirstSave(context: RoutineRunContext): StepSave {
  const [save] = context.saves;

  if (save === undefined) {
    throw new Error('No step save is waiting');
  }

  return save;
}

export function toStepRunContents(
  context: RoutineRunContext,
  { outcome, realSeconds, endedAt }: StepEnd
) {
  const step = context.steps[context.currentIndex];

  if (step === undefined) {
    return {};
  }

  const { taskId, stepId, estimateSeconds } = step;
  const startedAt = new Date(context.currentStartedAt).toISOString();
  const stepRun = { taskId, stepId, startedAt, estimateSeconds, realSeconds, outcome };
  return {
    currentStartedAt: endedAt,
    pausedAt: null,
    pauseSeconds: null,
    pausedMilliseconds: 0,
    extendedMilliseconds: 0,
    stepRuns: [...context.stepRuns, stepRun],
    pauseChanges: context.pauseChanges,
  };
}

function toRunFields({ runId, source, name }: RoutineRunContext): RunFields {
  if (source.type === 'routine') {
    return { runId, routineId: source.id, routineName: name };
  }

  return source.type === 'task'
    ? { runId, taskId: source.id }
    : { runId, taskId: source.taskId, stepId: source.id };
}

function toRunLoop(
  step: RunStep,
  { source, steps, currentIndex, skippedIndexes }: RoutineRunContext
) {
  const { entryKey, stepId, completionCount, loopCount, group } = step;
  const unfinished = steps.filter(
    (other, index) =>
      other.entryKey === entryKey && (index > currentIndex || skippedIndexes.includes(index))
  );
  const isLastRound = group === null || group.roundNumber === group.roundCount;
  return {
    completionCount,
    roundCount: group?.roundCount ?? 1,
    loopCount,
    isLastOfStep: isLastRound && unfinished.every(other => other.stepId !== stepId),
    isLastOfTask: source.type !== 'step' && unfinished.length === 0,
  } satisfies RunLoop;
}
