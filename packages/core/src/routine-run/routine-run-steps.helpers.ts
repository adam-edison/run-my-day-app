import type { RunLoop } from '../task/task-request.domain';
import type { RoutineRunClock, RoutineRunContext, StepEnd } from './routine-run.domain';
import { toRunLoop } from './run-loop.helpers';
import type { RunStep, StepSave } from './saved-run.domain';
import { toPauseEndsAt } from './run-pause.helpers';
import type { RunEndRecord, RunFields, RunStartRecord } from './run-record.domain';
import { toCurrentEndsAt, toRealSeconds } from './run-time.helpers';
import { toPlaceInRun } from './step-run-place.helpers';

const MILLISECONDS_PER_SECOND = 1000;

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
  const run = toCurrentLoop(step, context);
  const request = { id: taskId, stepId, timeSpentSeconds: realSeconds, run };
  return {
    ...toStepRunContents(context, { outcome: 'done', realSeconds, endedAt }),
    currentIndex: currentIndex + 1,
    saves: [...saves, { request, stepTitle }],
  };
}

export function toStoppedStepContents(context: RoutineRunContext, now: number) {
  const isWaiting = context.currentIndex >= context.steps.length;

  if (isWaiting) {
    return { currentStartedAt: now };
  }

  const realSeconds = toCurrentRealSeconds(context, now);
  return toStepRunContents(context, { outcome: 'interrupted', realSeconds, endedAt: now });
}

export function toRunStartRecord(context: RoutineRunContext): RunStartRecord {
  return { ...toRunFields(context), startedAt: context.runStartedAt };
}

export function toRunEndRecord(context: RoutineRunContext): RunEndRecord {
  const { steps, currentIndex, awayTaskIds, stoppedTaskIds } = context;
  const { stepRuns, pauseChanges, extensions } = context;
  const openTaskIds = [...awayTaskIds, ...stoppedTaskIds];
  const isComplete = currentIndex >= steps.length && openTaskIds.length === 0;
  const outcome = isComplete ? 'complete' : 'incomplete';
  const endedAt = new Date(context.currentStartedAt).toISOString();
  return { ...toRunFields(context), endedAt, outcome, stepRuns, pauseChanges, extensions };
}

export function readFirstSave(context: RoutineRunContext): StepSave {
  const [save] = context.saves;

  if (save === undefined) {
    throw new Error('No step save is waiting');
  }

  const { request, stepTitle } = save;
  const run = request.run && { ...request.run, runId: context.runId };
  return { request: { ...request, run }, stepTitle };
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
  const stepRun = {
    taskId,
    stepId,
    startedAt,
    estimateSeconds,
    realSeconds,
    outcome,
    pausedSeconds: toPausedSeconds(context, endedAt),
    addedSeconds: toAddedSeconds(context, step),
    place: toPlaceInRun(context, step, context.currentIndex),
  };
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

export function toRunFields({
  runId,
  source,
  name,
}: Pick<RoutineRunContext, 'runId' | 'source' | 'name'>): RunFields {
  if (source.type === 'routine') {
    return { runId, routineId: source.id, routineName: name };
  }

  return source.type === 'task'
    ? { runId, taskId: source.id }
    : { runId, taskId: source.taskId, stepId: source.id };
}

function toAddedSeconds(
  { extensions, currentStartedAt }: RoutineRunContext,
  step: RoutineRunContext['steps'][number]
): number {
  return extensions
    .filter(({ taskId, stepId }) => taskId === step.taskId && stepId === step.stepId)
    .filter(({ occurredAt }) => Date.parse(occurredAt) >= currentStartedAt)
    .reduce((sum, { addedSeconds }) => sum + addedSeconds, 0);
}

function toPausedSeconds(
  { pausedAt, pausedMilliseconds, downtimes, currentStartedAt }: RoutineRunContext,
  endedAt: number
): number {
  const openPause = pausedAt === null ? 0 : endedAt - pausedAt;
  const ownDowntimes = downtimes.filter(({ startedAt }) => startedAt >= currentStartedAt);
  const downMilliseconds = ownDowntimes
    .map(({ startedAt, endedAt: downUntil }) => downUntil - startedAt)
    .reduce((sum, length) => sum + length, 0);
  const paused = pausedMilliseconds + openPause - downMilliseconds;
  return Math.round(Math.max(0, paused) / MILLISECONDS_PER_SECOND);
}

function toCurrentLoop(
  step: RunStep,
  { source, steps, currentIndex, skippedIndexes }: RoutineRunContext
): RunLoop {
  const { entryKey, returned } = step;
  const unfinished = steps.filter(
    (other, index) =>
      other.entryKey === entryKey && (index > currentIndex || skippedIndexes.includes(index))
  );
  const unfinishedIds = [
    ...unfinished.map(other => other.stepId),
    ...(returned?.skippedStepIds ?? []),
  ];
  return toRunLoop(step, returned?.origin.source ?? source, unfinishedIds);
}
