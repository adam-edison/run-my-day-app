import { toNextStop } from '../block-run/block-room.helpers';
import {
  listUnfinishedStepIds,
  toProgressAfterInterruption,
  toProgressAfterLeave,
  toProgressAfterStep,
  toProgressAfterTaskSkip,
} from '../block-run/block-progress.helpers';
import type { BlockProgress, PlayedStep, SkippedLoop } from '../block-run/block-plan.domain';
import type { RoutineRunContext } from './routine-run.domain';
import type { RunStep } from './run-step.domain';
import type { BlockContents, PlayableLists } from './run-block.domain';
import { markStepDone } from '../task/task-progress.helpers';
import { toCompletedTask } from './run-task.helpers';
import { toSecondsNeeded } from './run-time.helpers';

const MILLISECONDS_PER_SECOND = 1000;

export function listCurrentBlockSteps({
  block,
  steps,
  currentIndex,
}: Pick<RoutineRunContext, 'block' | 'steps' | 'currentIndex'>): RunStep[] {
  const current = steps.slice(currentIndex, currentIndex + 1);
  return block === null ? [] : current.filter(step => step.returned === undefined);
}

export function listUnfinishedBlockStepIds({ block }: Pick<RoutineRunContext, 'block'>): string[] {
  return block === null ? [] : listUnfinishedStepIds(block.opened);
}

export function listSkippedBlockLoops(context: RoutineRunContext): SkippedLoop[] {
  const isInBlock = listCurrentBlockSteps(context).length > 0;
  return isInBlock ? (context.block?.opened.skippedLoops ?? []) : [];
}

export function toBlockAfterStep(
  context: RoutineRunContext,
  played: PlayedStep,
  endedAt: number
): BlockContents {
  const { blockLists, ...changed } = toChangedBlock(context, endedAt, opened =>
    toProgressAfterStep(opened, played)
  );
  const [step] = listCurrentBlockSteps(context);
  const isDone = step !== undefined && blockLists !== null && played.outcome === 'done';
  return { ...changed, blockLists: isDone ? toListsAfterLoop(blockLists, step) : blockLists };
}

export function toBlockAfterTaskSkip(context: RoutineRunContext, endedAt: number): BlockContents {
  return toChangedBlock(context, endedAt, opened => toProgressAfterTaskSkip(opened, 0));
}

export function toBlockAfterLeave(context: RoutineRunContext, leftAt: number): BlockContents {
  return toChangedBlock(context, leftAt, toProgressAfterLeave);
}

export function toBlockAfterInterruption(
  context: RoutineRunContext,
  { realSeconds, endedAt }: { realSeconds: number; endedAt: number }
): BlockContents {
  return toChangedBlock(context, endedAt, opened =>
    toProgressAfterInterruption(opened, realSeconds)
  );
}

export function isStepBlocked(context: RoutineRunContext): boolean {
  const { block, steps, currentIndex, currentStartedAt, isStepStarted } = context;
  const step = steps[currentIndex];
  const isFirstOfBlock = block !== null && currentIndex === 0;

  if (step === undefined || isStepStarted || isFirstOfBlock) {
    return false;
  }

  const nextStop = toNextStopOfRun(context);
  return currentStartedAt + toSecondsNeeded(step) * MILLISECONDS_PER_SECOND > nextStop;
}

function toNextStopOfRun({ block, nextBlock }: RoutineRunContext): number {
  return toNextStop({
    blockEndsAt: block?.endsAt ?? null,
    bufferMinutes: block?.bufferMinutes ?? 0,
    nextBlockStartsAt: nextBlock?.startsAt ?? null,
  });
}

function toChangedBlock(
  context: RoutineRunContext,
  now: number,
  toProgress: (opened: BlockProgress) => BlockProgress
): BlockContents {
  const { block, blockLists } = context;
  const [step] = listCurrentBlockSteps(context);

  if (block === null || step === undefined) {
    return { block, blockLists };
  }

  const progress = toProgress(block.opened);
  const isCompleted = progress.completedTaskIds.length > block.opened.completedTaskIds.length;
  const isListChanged = isCompleted && blockLists !== null;
  return {
    block: { ...block, progress, opened: progress },
    blockLists: isListChanged ? toListsAfterTask(blockLists, step.taskId, now) : blockLists,
  };
}

function toListsAfterLoop(lists: PlayableLists, step: RunStep): PlayableLists {
  const { taskId, stepId, completionCount } = step;
  const loop = { stepId, timeSpentSeconds: null };
  const tasks = lists.tasks.map(task =>
    task.id === taskId && task.completionCount === completionCount
      ? { ...task, steps: markStepDone(task.steps, task.groups, loop) }
      : task
  );
  return { ...lists, tasks };
}

function toListsAfterTask(lists: PlayableLists, taskId: string, now: number): PlayableLists {
  const nowText = new Date(now).toISOString();
  const tasks = lists.tasks.map(task =>
    task.id === taskId ? toCompletedTask(task, lists.history, nowText) : task
  );
  return { ...lists, tasks };
}
