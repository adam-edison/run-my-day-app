import type { BlockProgress } from '../block-run/block-plan.domain';
import { toProgressAfterInterruption } from '../block-run/block-progress.helpers';
import type { BlockOnNow } from '../plan-view/plan-view.domain';
import type { KeptBlock } from './event-memory.domain';
import type { RoutineRunContext } from './routine-run.domain';
import { listCurrentBlockSteps } from './run-block.helpers';
import { isGoing } from './run-list-state.helpers';
import type { ListedRun, RunListSnapshot } from './run-list.domain';

const MILLISECONDS_PER_SECOND = 1000;

export function listBlocksOnNow({ context }: RunListSnapshot, now: number): BlockOnNow[] {
  const { eventMemory, runs } = context;
  const onNow = eventMemory.blocks.filter(({ endsAt }) => endsAt > now);
  return onNow.map(kept => toBlockOnNow(kept, runs, now));
}

function toBlockOnNow(kept: KeptBlock, runs: ListedRun[], now: number): BlockOnNow {
  const { eventId, blockId, state, play } = kept;
  const run = runs.find(({ actor }) => actor.id === kept.runId);
  const block = run?.snapshot.context.block;

  if (run === undefined || !block || !isGoing(run)) {
    const plan = state === 'finished' ? null : play.plan;
    return { eventId, blockId, plan, progress: play.progress };
  }

  const progress = toPlayedProgress(block.opened, run.snapshot.context, now);
  return { eventId, blockId, plan: block.plan, progress };
}

function toPlayedProgress(
  progress: BlockProgress,
  context: RoutineRunContext,
  now: number
): BlockProgress {
  const { entryRun } = progress;
  const [step, ...laterSteps] = entryRun?.steps ?? [];
  const isInBlock = listCurrentBlockSteps(context).length > 0;

  if (entryRun === null || step === undefined || !isInBlock) {
    return progress;
  }

  const { currentStartedAt, pausedAt, pausedMilliseconds, extendedMilliseconds } = context;
  const playedMilliseconds = (pausedAt ?? now) - currentStartedAt - pausedMilliseconds;
  const wholeSeconds = Math.floor(playedMilliseconds / MILLISECONDS_PER_SECOND);
  const playedSeconds = Math.max(0, wholeSeconds);
  const extendedSeconds = extendedMilliseconds / MILLISECONDS_PER_SECOND;
  const extended = { ...step, estimateSeconds: step.estimateSeconds + extendedSeconds };
  const opened = { ...progress, entryRun: { ...entryRun, steps: [extended, ...laterSteps] } };
  return toProgressAfterInterruption(opened, playedSeconds);
}
