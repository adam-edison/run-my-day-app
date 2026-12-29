import type { RoutineRunContext, SavedRun, StoredRun } from './routine-run.domain';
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
  isStepStarted: true,
  block: null,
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
    isStepStarted,
    block,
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
    isStepStarted,
    block,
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

export function toRestoredContents({ savedAt, ...savedRun }: SavedRun, openedAt: number) {
  const kept = { ...contentsOfOlderRun, ...savedRun, busyTaskIds: [], blockLists: null };
  const now = Math.min(openedAt, kept.block?.endsAt ?? openedAt);
  const run = toContextAfterPause(kept, now);
  const pauseEndsAt = toPauseEndsAt(kept);
  const downtimeStart = pauseEndsAt > now ? savedAt : Math.max(savedAt, pauseEndsAt);
  const isCounting = run.isStepStarted && run.pausedAt === null;
  const downtime = isCounting ? Math.max(0, now - downtimeStart) : 0;
  const pausedMilliseconds = run.pausedMilliseconds + downtime;
  return { ...run, pausedMilliseconds, isRestored: true, notes: [] };
}
