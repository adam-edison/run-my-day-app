import type { BackgroundTask } from './background-task.domain';
import type { RoutineRunContext } from './routine-run.domain';
import type { RunStep } from './run-step.domain';
import type { RunPosition, SavedRun } from './saved-run.domain';
import type { RunStepWithOneGroup, StoredBackgroundTask, StoredRun } from './stored-run.domain';
import { toContentsAtPlannedPause, withPlannedPause } from './run-catch-up.helpers';
import { toContextAfterPause } from './run-pause.helpers';

const contentsOfNewRun = {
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
  nextBlock: null,
};

export function toRunsInPauseOrder<Run extends SavedRun>(runs: Run[]): Run[] {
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

export function toSavedRun(current: RoutineRunContext, savedAt: number): SavedRun {
  const context = { ...current, ...toContentsAtPlannedPause(current) };
  return {
    runId: context.runId,
    source: context.source,
    name: context.name,
    announcesStart: context.announcesStart,
    announcesEnd: context.announcesEnd,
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

export function toRestoredContents(
  { savedAt: _savedAt, ...savedRun }: SavedRun,
  { openedAt, heldFrom }: { openedAt: number; heldFrom: number | null }
) {
  const kept = { ...contentsOfNewRun, ...savedRun, busyTaskIds: [], blockLists: null };
  const now = Math.min(openedAt, kept.block?.endsAt ?? openedAt);
  const heldAt = heldFrom !== null && heldFrom < now ? heldFrom : null;
  const played = toContextAfterPause(kept, heldAt ?? now);
  const run = withPlannedPause(played);
  const isHeld = run.pausedAt !== null && run.pauseSeconds === null;
  const pausesAt = run.pausesAt ?? (isHeld ? null : heldAt);
  const isContinued = kept.isStepStarted || isRunWaiting(kept);
  return { ...run, pausesAt, isRestored: true, isContinued, notes: [] };
}

function toStepWithGroups(step: RunStep | RunStepWithOneGroup): RunStep {
  if ('groups' in step) {
    return step;
  }

  const { group, ...fields } = step;
  return { ...fields, groups: group === null ? [] : [group] };
}
