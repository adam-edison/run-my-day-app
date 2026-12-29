import type { RoutineRunContext } from './routine-run.domain';
import type { Downtime, SavedRun, StoredRun } from './saved-run.domain';
import { toContextAfterPause, toPauseEndsAt } from './run-pause.helpers';

export function toRunsInPauseOrder(runs: SavedRun[]): SavedRun[] {
  return [...runs].sort((one, other) => toPauseOrder(one) - toPauseOrder(other));
}

export function toPauseOrder({ pausedAt }: Pick<SavedRun, 'pausedAt'>): number {
  return pausedAt ?? Number.MAX_SAFE_INTEGER;
}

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
    downtimes,
    extensions,
    skippedIndexes,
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
    downtimes,
    extensions,
    skippedIndexes,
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

export function toRestoredContents(
  {
    savedAt,
    pauseSeconds = null,
    pauseChanges = [],
    downtimes = [],
    extendedMilliseconds = 0,
    extensions = [],
    skippedIndexes = [],
    innerRuns = [],
    innerRunRecords = [],
    ...savedRun
  }: SavedRun,
  now: number
) {
  const kept = {
    ...savedRun,
    pauseSeconds,
    pauseChanges,
    extendedMilliseconds,
    extensions,
    skippedIndexes,
    innerRuns,
    innerRunRecords,
  };
  const run = toContextAfterPause(kept, now);
  const pauseEndsAt = toPauseEndsAt(kept);
  const startedAt = pauseEndsAt > now ? savedAt : Math.max(savedAt, pauseEndsAt);
  const restored = withDowntime({ ...run, downtimes }, { startedAt, endedAt: now });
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
