import type { RoutineRunContext, SavedRun } from './routine-run.domain';
import { toContextAfterPause, toPauseEndsAt } from './run-pause.helpers';

export function toSavedRun(context: RoutineRunContext, savedAt: number): SavedRun {
  const {
    runId,
    routineId,
    routineName,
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
    saves,
  } = context;
  return {
    runId,
    routineId,
    routineName,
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
    saves,
    savedAt,
  };
}

export function toRestoredContents(
  {
    savedAt,
    pauseSeconds = null,
    pauseChanges = [],
    extendedMilliseconds = 0,
    extensions = [],
    skippedIndexes = [],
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
  };
  const run = toContextAfterPause(kept, now);
  const pauseEndsAt = toPauseEndsAt(kept);
  const downtimeStart = pauseEndsAt > now ? savedAt : Math.max(savedAt, pauseEndsAt);
  const downtime = run.pausedAt === null ? Math.max(0, now - downtimeStart) : 0;
  const pausedMilliseconds = run.pausedMilliseconds + downtime;
  return { ...run, pausedMilliseconds, isRestored: true, isRunRequested: false, notes: [] };
}
