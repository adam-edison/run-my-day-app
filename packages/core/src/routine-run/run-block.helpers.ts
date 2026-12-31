import {
  listUnfinishedStepIds,
  toProgressAfterInterruption,
  toProgressAfterLeave,
  toProgressAfterStep,
  toProgressAfterTaskSkip,
  toProgressAfterViewStop,
} from '../block-run/block-progress.helpers';
import type { BlockProgress, PlayedStep, SkippedLoop } from '../block-run/block-plan.domain';
import {
  toListsAfterLoop,
  toListsAfterStop,
  toListsAfterTask,
} from '../block-run/block-task-lists.helpers';
import type { RoutineRunContext } from './routine-run.domain';
import type { RunStep } from './run-step.domain';
import type { BlockContents, BlockStepEnd } from './run-block.domain';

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
  return {
    ...changed,
    blockLists: isDone ? { ...blockLists, ...toListsAfterLoop(blockLists, step) } : blockLists,
  };
}

export function toBlockAfterTaskSkip(
  context: RoutineRunContext,
  { realSeconds, endedAt }: BlockStepEnd
): BlockContents {
  return toChangedBlock(context, endedAt, opened => toProgressAfterTaskSkip(opened, realSeconds));
}

export function toBlockAfterViewStop(
  context: RoutineRunContext,
  { realSeconds, endedAt }: BlockStepEnd
): BlockContents {
  const { block, blockLists } = context;
  const [step] = listCurrentBlockSteps(context);
  const entry = block?.plan.entries[block.opened.position];

  if (step === undefined || entry === undefined) {
    return { block, blockLists };
  }

  const { block: stopped } = toChangedBlock(context, endedAt, opened =>
    toProgressAfterViewStop(entry, opened, realSeconds)
  );
  const isListed = blockLists !== null;
  return {
    block: stopped,
    blockLists: isListed
      ? { ...blockLists, ...toListsAfterStop(blockLists, step, realSeconds) }
      : null,
  };
}

export function toBlockAfterLeave(context: RoutineRunContext, leftAt: number): BlockContents {
  return toChangedBlock(context, leftAt, toProgressAfterLeave);
}

export function toBlockAfterInterruption(
  context: RoutineRunContext,
  { realSeconds, endedAt }: BlockStepEnd
): BlockContents {
  return toChangedBlock(context, endedAt, opened =>
    toProgressAfterInterruption(opened, realSeconds)
  );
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
    blockLists: isListChanged
      ? {
          ...blockLists,
          ...toListsAfterTask({ ...blockLists, now: new Date(now).toISOString() }, step.taskId),
        }
      : blockLists,
  };
}
