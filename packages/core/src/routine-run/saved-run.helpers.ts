import type { BackgroundTask } from './background-task.domain';
import type { RoutineRunContext, RunStep, SavedRun } from './routine-run.domain';
import type { RunStepWithOneGroup, StoredBackgroundTask, StoredRun } from './stored-run.domain';
import { toContextAfterPause, toPauseEndsAt } from './run-pause.helpers';

const contentsOfOlderRun = {
  pauseSeconds: null,
  pauseChanges: [],
  extendedMilliseconds: 0,
  extensions: [],
  skippedIndexes: [],
  awayTaskIds: [],
  stoppedTaskIds: [],
  innerRuns: [],
  innerRunRecords: [],
};

export function toSavedRun(context: RoutineRunContext, savedAt: number): SavedRun {
  const {
    runId,
    source,
    name,
    timeZone,
    steps,
    currentIndex,
    currentStartedAt,
    pausedAt,
    pauseSeconds,
    pausedMilliseconds,
    extendedMilliseconds,
    runStartedAt,
    stepRuns,
    pauseChanges,
    extensions,
    skippedIndexes,
    awayTaskIds,
    stoppedTaskIds,
    innerRuns,
    innerRunRecords,
    saves,
  } = context;
  return {
    runId,
    source,
    name,
    timeZone,
    steps,
    currentIndex,
    currentStartedAt,
    pausedAt,
    pauseSeconds,
    pausedMilliseconds,
    extendedMilliseconds,
    runStartedAt,
    stepRuns,
    pauseChanges,
    extensions,
    skippedIndexes,
    awayTaskIds,
    stoppedTaskIds,
    innerRuns,
    innerRunRecords,
    saves,
    savedAt,
  };
}

export function toCurrentRun(run: StoredRun): SavedRun {
  const steps = run.steps.map(toStepWithGroups);

  if ('source' in run) {
    return { ...run, steps };
  }

  const { routineId, routineName, ...contents } = run;
  const source = { type: 'routine' as const, id: routineId };
  return { ...contents, steps, source, name: routineName };
}

export function toCurrentBackgroundTask(task: StoredBackgroundTask): BackgroundTask {
  return { ...task, steps: task.steps.map(toStepWithGroups) };
}

export function toRestoredContents({ savedAt, ...savedRun }: SavedRun, now: number) {
  const kept = { ...contentsOfOlderRun, ...savedRun, busyTaskIds: [] };
  const run = toContextAfterPause(kept, now);
  const pauseEndsAt = toPauseEndsAt(kept);
  const downtimeStart = pauseEndsAt > now ? savedAt : Math.max(savedAt, pauseEndsAt);
  const downtime = run.pausedAt === null ? Math.max(0, now - downtimeStart) : 0;
  const pausedMilliseconds = run.pausedMilliseconds + downtime;
  return { ...run, pausedMilliseconds, isRestored: true, notes: [] };
}

function toStepWithGroups(step: RunStep | RunStepWithOneGroup): RunStep {
  if ('groups' in step) {
    return step;
  }

  const { group, ...fields } = step;
  return { ...fields, groups: group === null ? [] : [group] };
}
