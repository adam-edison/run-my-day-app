import { formatEstimate } from '../task/task-estimate.helpers';
import type { NextBlock } from './run-block.domain';
import type { RunNoFit, WaitingRunState } from './run-bar.domain';
import { toSecondsNeeded } from './run-time.helpers';

const MILLISECONDS_PER_MINUTE = 60_000;
const SECONDS_PER_MINUTE = 60;

export function toRunNoFit(state: WaitingRunState, now: number): RunNoFit {
  const step = state.steps[state.currentIndex];
  const neededSeconds = step === undefined ? 0 : toSecondsNeeded(step);
  return {
    stepTitle: step?.stepTitle ?? '',
    needText: `Does not fit: it needs ${formatEstimate(neededSeconds)}`,
    ...toStopTexts(state, now),
  };
}

function toStopTexts(
  { name, blockEndsAt, bufferMinutes, nextBlock }: WaitingRunState,
  now: number
): Pick<RunNoFit, 'timeText' | 'stopText'> {
  if (blockEndsAt !== null && isEndFirst(blockEndsAt, bufferMinutes, nextBlock)) {
    const timeText = toWaitText(blockEndsAt - now);
    const bufferText = bufferMinutes === 0 ? '' : `, with a buffer of ${bufferMinutes} min`;
    return { timeText, stopText: `${name} ends in ${timeText}${bufferText}` };
  }

  const timeText = toWaitText((nextBlock?.startsAt ?? now) - now);
  return { timeText, stopText: `${nextBlock?.name ?? name} starts in ${timeText}` };
}

function isEndFirst(endsAt: number, bufferMinutes: number, nextBlock: NextBlock | null): boolean {
  const lastStart = endsAt - bufferMinutes * MILLISECONDS_PER_MINUTE;
  return nextBlock === null || lastStart <= nextBlock.startsAt;
}

function toWaitText(milliseconds: number): string {
  const wholeMinutes = Math.floor(milliseconds / MILLISECONDS_PER_MINUTE);
  return wholeMinutes < 1 ? 'less than 1 min' : formatEstimate(wholeMinutes * SECONDS_PER_MINUTE);
}
