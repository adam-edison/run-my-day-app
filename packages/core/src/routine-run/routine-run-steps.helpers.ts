import type { RunLoop } from '../task/task-request.domain';
import { toRoutineOwner } from './inner-run.helpers';
import type { RoutineRunClock, RoutineRunContext, StepEnd } from './routine-run.domain';
import type { RunStep } from './run-step.domain';
import {
  listCurrentBlockSteps,
  listUnfinishedBlockStepIds,
  toBlockAfterStep,
} from './run-block.helpers';
import { toRunLoop } from './run-loop.helpers';
import { toPauseEndsAt } from './run-pause.helpers';
import type { StepSave } from './run-save.domain';
import { toCurrentEndsAt, toRealSeconds, toViewEndsAt } from './run-time.helpers';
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

export function toViewTimeLeft(context: RoutineRunContext, clock: RoutineRunClock): number {
  const endsAt = toViewEndsAt(context);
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

  const { taskId, stepId, stepTitle, elapsedSeconds = 0 } = step;
  const run = toCurrentLoop(step, context);
  const timeSpentSeconds = elapsedSeconds + realSeconds;
  const request = { id: taskId, stepId, timeSpentSeconds, run };
  return {
    ...toStepRunContents(context, { outcome: 'done', realSeconds, endedAt }),
    ...toBlockAfterStep(context, { outcome: 'done', playedSeconds: realSeconds }, endedAt),
    currentIndex: currentIndex + 1,
    saves: [...saves, { request, stepTitle }],
  };
}

export function toStoppedStepContents(context: RoutineRunContext, now: number) {
  const step = context.steps[context.currentIndex];

  if (step === undefined || !context.isStepStarted) {
    return { currentStartedAt: now };
  }

  const { taskId, stepId, stepTitle, elapsedSeconds = 0 } = step;
  const realSeconds = toCurrentRealSeconds(context, now);
  const request = { id: taskId, stepId, runId: context.runId };
  const readying = { type: 'setStepReady' as const, request, stepTitle };
  return {
    ...toStepRunContents(context, { outcome: 'interrupted', realSeconds, endedAt: now }),
    saves: elapsedSeconds > 0 ? [...context.saves, readying] : context.saves,
  };
}

export function readFirstSave(context: RoutineRunContext): StepSave {
  const [save] = context.saves;

  if (save === undefined) {
    throw new Error('No step save is waiting');
  }

  if (save.type === 'interruptStep' || save.type === 'setStepReady') {
    return save;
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
    ...toRoutineOwner(step),
  };
  return {
    currentStartedAt: endedAt,
    isStepStarted: false,
    pausedAt: null,
    pauseSeconds: null,
    pausedMilliseconds: 0,
    extendedMilliseconds: 0,
    stepRuns: [...context.stepRuns, stepRun],
    pauseChanges: context.pauseChanges,
  };
}

function toAddedSeconds(
  { extensions, currentStartedAt }: RoutineRunContext,
  step: RunStep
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

function toCurrentLoop(step: RunStep, context: RoutineRunContext): RunLoop {
  const { source, steps, currentIndex, skippedIndexes } = context;
  const { entryKey, returned } = step;

  if (listCurrentBlockSteps(context).length > 0) {
    const unfinishedBlockIds = listUnfinishedBlockStepIds(context);
    return toRunLoop(step, source, unfinishedBlockIds);
  }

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
