import type { RoutineRunContext } from './routine-run.domain';
import type { Downtime, RunPosition, SavedRun, StoredRun } from './saved-run.domain';
import { toContextAfterPause, toPauseEndsAt } from './run-pause.helpers';

const contentsOfOlderRun = {
  pauseSeconds: null,
  pauseChanges: [],
  downtimes: [],
  extendedMilliseconds: 0,
  extensions: [],
  skippedIndexes: [],
  awayTaskIds: [],
  stoppedTaskIds: [],
  innerRuns: [],
  innerRunRecords: [],
  isStepStarted: true,
  block: null,
  nextBlock: null,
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
  return {
    runId: context.runId,
    source: context.source,
    name: context.name,
    timeZone: context.timeZone,
    steps: context.steps,
    currentIndex: context.currentIndex,
    currentStartedAt: context.currentStartedAt,
    isStepStarted: context.isStepStarted,
    pausedAt: context.pausedAt,
    pauseSeconds: context.pauseSeconds,
    pausedMilliseconds: context.pausedMilliseconds,
    extendedMilliseconds: context.extendedMilliseconds,
    runStartedAt: context.runStartedAt,
    block: context.block,
    nextBlock: context.nextBlock,
    stepRuns: context.stepRuns,
    pauseChanges: context.pauseChanges,
    downtimes: context.downtimes,
    extensions: context.extensions,
    skippedIndexes: context.skippedIndexes,
    awayTaskIds: context.awayTaskIds,
    stoppedTaskIds: context.stoppedTaskIds,
    innerRuns: context.innerRuns,
    innerRunRecords: context.innerRunRecords,
    saves: context.saves,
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
  const startedAt = pauseEndsAt > now ? savedAt : Math.max(savedAt, pauseEndsAt);
  const restored = run.isStepStarted
    ? withDowntime(run, { startedAt, endedAt: now })
    : withStepReleased(run, now);
  return { ...restored, isRestored: true, notes: [] };
}

export function withStepReleased<
  Run extends Pick<RoutineRunContext, 'steps' | 'currentIndex' | 'currentStartedAt' | 'pausedAt'>,
>(run: Run, now: number): Run {
  const isWaitingToStart = run.pausedAt === null && !isRunWaiting(run);
  return isWaitingToStart ? { ...run, currentStartedAt: now } : run;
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
