import type { RoutineRunContext, SavedRun } from './routine-run.domain';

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
    pausedMilliseconds,
    runStartedAt,
    stepRuns,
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
    pausedMilliseconds,
    runStartedAt,
    stepRuns,
    saves,
    savedAt,
  };
}

export function toRestoredContents({ savedAt, ...run }: SavedRun, now: number) {
  const downtime = Math.max(0, now - savedAt);
  const isPaused = run.pausedAt !== null;
  const pausedMilliseconds = isPaused ? run.pausedMilliseconds : run.pausedMilliseconds + downtime;
  return { ...run, pausedMilliseconds, isRestored: true, isRunRequested: false, notes: [] };
}
