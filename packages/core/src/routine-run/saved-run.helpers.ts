import type { BackgroundTask } from './background-task.domain';
import type { RoutineRunContext } from './routine-run.domain';
import type { Downtime, RunPosition, RunStep, SavedRun } from './saved-run.domain';
import type { RunStepWithOneGroup, StoredBackgroundTask, StoredRun } from './stored-run.domain';
import { toContextAfterPause, toPauseEndsAt } from './run-pause.helpers';

const contentsOfOlderRun = {
  places: [],
  pauseSeconds: null,
  pauseChanges: [],
  downtimes: [],
  extendedMilliseconds: 0,
  extensions: [],
  skippedIndexes: [],
  awayTaskIds: [],
  stoppedTaskIds: [],
  busyTaskIds: [],
  innerRuns: [],
  innerRunRecords: [],
};

export function toRunsInPauseOrder(runs: SavedRun[]): SavedRun[] {
  return [...runs].sort((one, other) => toPauseOrder(one) - toPauseOrder(other));
}

export function toPauseOrder(run: RunPosition & Pick<SavedRun, 'pausedAt'>): number {
  return isRunWaiting(run) ? run.currentStartedAt : (run.pausedAt ?? Number.MAX_SAFE_INTEGER);
}

export function isRunWaiting({
  steps,
  currentIndex,
}: Pick<RunPosition, 'steps' | 'currentIndex'>): boolean {
  return currentIndex >= steps.length;
}

export function toSavedRun(context: RoutineRunContext, savedAt: number): SavedRun {
  const {
    steps,
    places,
    currentIndex,
    currentStartedAt,
    pausedAt,
    pauseSeconds,
    pausedMilliseconds,
    extendedMilliseconds,
    runStartedAt,
    stepRuns,
    pauseChanges,
    downtimes,
    extensions,
    skippedIndexes,
    awayTaskIds,
    stoppedTaskIds,
    busyTaskIds,
    innerRuns,
    innerRunRecords,
    saves,
  } = context;
  return {
    ...toStartFields(context),
    steps,
    places,
    currentIndex,
    currentStartedAt,
    pausedAt,
    pauseSeconds,
    pausedMilliseconds,
    extendedMilliseconds,
    runStartedAt,
    stepRuns,
    pauseChanges,
    downtimes,
    extensions,
    skippedIndexes,
    awayTaskIds,
    stoppedTaskIds,
    busyTaskIds,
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
  const kept = { ...contentsOfOlderRun, ...savedRun };
  const run = toContextAfterPause(kept, now);
  const pauseEndsAt = toPauseEndsAt(kept);
  const startedAt = pauseEndsAt > now ? savedAt : Math.max(savedAt, pauseEndsAt);
  const restored = withDowntime(run, { startedAt, endedAt: now });
  return { ...restored, isRestored: true, notes: [] };
}

function toStartFields(context: RoutineRunContext) {
  const { runId, source, name, announcesStart, announcesEnd, timeZone } = context;
  return { runId, source, name, announcesStart, announcesEnd, timeZone };
}

function withDowntime<
  Run extends Pick<RoutineRunContext, 'pausedAt' | 'pausedMilliseconds' | 'downtimes'>,
>(run: Run, downtime: Downtime): Run {
  const { startedAt, endedAt } = downtime;

  if (run.pausedAt !== null || startedAt >= endedAt) {
    return run;
  }

  const pausedMilliseconds = run.pausedMilliseconds + endedAt - startedAt;
  return { ...run, pausedMilliseconds, downtimes: [...run.downtimes, downtime] };
}

function toStepWithGroups(step: RunStep | RunStepWithOneGroup): RunStep {
  if ('groups' in step) {
    return step;
  }

  const { group, ...fields } = step;
  return { ...fields, groups: group === null ? [] : [group] };
}
