import type { RoutineRunContext, SavedRun, StoredRun } from './routine-run.domain';
import { toContextAfterPause, toPauseEndsAt } from './run-pause.helpers';

export function toSavedRun(context: RoutineRunContext, savedAt: number): SavedRun {
  const {
    runId,
    source,
    name,
    announcesStart,
    announcesEnd,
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
    innerRuns,
    innerRunRecords,
    saves,
  } = context;
  return {
    runId,
    source,
    name,
    announcesStart,
    announcesEnd,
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
  const downtimeStart = pauseEndsAt > now ? savedAt : Math.max(savedAt, pauseEndsAt);
  const downtime = run.pausedAt === null ? Math.max(0, now - downtimeStart) : 0;
  const pausedMilliseconds = run.pausedMilliseconds + downtime;
  return { ...run, pausedMilliseconds, isRestored: true, notes: [] };
}
