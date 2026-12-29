import { formatEstimate } from '../task/task-estimate.helpers';
import type { RoutineRunState } from './routine-run.domain';
import type { NextBlock } from './run-block.domain';
import type { RunNoFit } from './run-bar.domain';

const MILLISECONDS_PER_MINUTE = 60_000;
const SECONDS_PER_MINUTE = 60;

export function toRunNoFit(
  {
    name,
    steps,
    currentIndex,
    blockEndsAt,
    bufferMinutes,
    nextBlock,
  }: Pick<
    RoutineRunState,
    'name' | 'steps' | 'currentIndex' | 'blockEndsAt' | 'bufferMinutes' | 'nextBlock'
  >,
  now: number
): RunNoFit {
  const stepCount = steps.length - currentIndex;
  const title =
    stepCount === 1 ? 'Remaining step does not fit' : `Remaining ${stepCount} steps do not fit`;

  if (blockEndsAt !== null && isEndFirst(blockEndsAt, bufferMinutes, nextBlock)) {
    const timeText = toWaitText(blockEndsAt - now);
    return { title, timeText, stopText: `${name} ends in ${timeText}` };
  }

  const timeText = toWaitText((nextBlock?.startsAt ?? now) - now);
  return { title, timeText, stopText: `${nextBlock?.name ?? name} starts in ${timeText}` };
}

function isEndFirst(endsAt: number, bufferMinutes: number, nextBlock: NextBlock | null): boolean {
  const lastStart = endsAt - bufferMinutes * MILLISECONDS_PER_MINUTE;
  return nextBlock === null || lastStart <= nextBlock.startsAt;
}

function toWaitText(milliseconds: number): string {
  const wholeMinutes = Math.ceil(milliseconds / MILLISECONDS_PER_MINUTE);
  const minutes = Math.max(1, wholeMinutes);
  return formatEstimate(minutes * SECONDS_PER_MINUTE);
}
