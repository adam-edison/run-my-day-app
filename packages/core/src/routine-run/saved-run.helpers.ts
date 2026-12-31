import type { BackgroundTask } from './background-task.domain';
import type { RoutineRunContext } from './routine-run.domain';
import type { RunStep } from './run-step.domain';
import type { Downtime, RunPosition, SavedRun } from './saved-run.domain';
import type { RunStepWithOneGroup, StoredBackgroundTask, StoredRun } from './stored-run.domain';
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

function toStepWithGroups(step: RunStep | RunStepWithOneGroup): RunStep {
  if ('groups' in step) {
    return step;
  }

  const { group, ...fields } = step;
  return { ...fields, groups: group === null ? [] : [group] };
}
