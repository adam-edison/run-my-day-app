import type { RoutineRunContext } from './routine-run.domain';
import type { Downtime, RunPosition, SavedRun, StoredRun } from './saved-run.domain';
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
    runId,
    source,
    name,
    timeZone,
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
    runId,
    source,
    name,
    timeZone,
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

export function toRunWithSource(run: StoredRun): SavedRun {
  if ('source' in run) {
    return run;
  }

  const { routineId, routineName, ...contents } = run;
  return { ...contents, source: { type: 'routine', id: routineId }, name: routineName };
}

export function toRestoredContents({ savedAt, ...savedRun }: SavedRun, now: number) {
  const kept = { ...contentsOfOlderRun, ...savedRun };
  const run = toContextAfterPause(kept, now);
  const pauseEndsAt = toPauseEndsAt(kept);
  const startedAt = pauseEndsAt > now ? savedAt : Math.max(savedAt, pauseEndsAt);
  const restored = withDowntime(run, { startedAt, endedAt: now });
  return { ...restored, isRestored: true, notes: [] };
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
