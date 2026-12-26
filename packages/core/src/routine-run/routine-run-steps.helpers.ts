import type { RunLoop } from '../task/task-request.domain';
import type {
  RoutineRunClock,
  RoutineRunContext,
  RunStep,
  StepSave,
  StepEnd,
} from './routine-run.domain';
import { toPauseEndsAt } from './run-pause.helpers';
import type { RunEndRecord, RunStartRecord } from './run-record.domain';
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
  const [step] = steps.slice(currentIndex);

  if (step === undefined) {
    return {};
  }

  const { taskId, stepId, stepTitle } = step;
  const laterSteps = steps.slice(currentIndex + 1);
  const run = toRunLoop(step, laterSteps);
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
  const { runId, routineId, routineName, runStartedAt } = context;
  return { runId, routineId, routineName, startedAt: runStartedAt };
}

export function toRunEndRecord(context: RoutineRunContext): RunEndRecord {
  const { runId, routineId, routineName, steps, currentIndex } = context;
  const { stepRuns, pauseChanges, extensions } = context;
  const outcome = currentIndex < steps.length ? 'incomplete' : 'complete';
  const endedAt = new Date(context.currentStartedAt).toISOString();
  return {
    runId,
    routineId,
    routineName,
    endedAt,
    outcome,
    stepRuns,
    pauseChanges,
    extensions,
  };
}

export function readFirstSave(context: RoutineRunContext): StepSave {
  const [save] = context.saves;

  if (save === undefined) {
    throw new Error('No step save is waiting');
  }

  return save;
}

function toRunLoop(step: RunStep, laterSteps: RunStep[]): RunLoop {
  const { entryKey, stepId, completionCount, loopCount, group } = step;
  const laterStepsOfTask = laterSteps.filter(later => later.entryKey === entryKey);
  return {
    completionCount,
    roundCount: group?.roundCount ?? 1,
    loopCount,
    isLastOfStep: laterStepsOfTask.every(later => later.stepId !== stepId),
    isLastOfTask: laterStepsOfTask.length === 0,
  };
}

function toStepRunContents(context: RoutineRunContext, { outcome, realSeconds, endedAt }: StepEnd) {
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
