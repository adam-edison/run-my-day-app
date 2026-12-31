import { toNextStop } from '../block-run/block-room.helpers';
import { formatEstimate } from '../task/task-estimate.helpers';
import type { NextBlock } from './run-block.domain';
import type { RunStopNote, StoppableRun } from './run-stop-note.domain';
import { toStepTimeLeft } from './run-time.helpers';

const MILLISECONDS_PER_MINUTE = 60_000;
const SECONDS_PER_MINUTE = 60;

export function listRunStopNotes(run: StoppableRun, now: number): RunStopNote[] {
  const { blockEndsAt, bufferMinutes, nextBlock } = run;
  const leftMilliseconds = toStepTimeLeft(run, now);
  const nextBlockStartsAt = nextBlock?.startsAt ?? null;
  const nextStop = toNextStop({ blockEndsAt, bufferMinutes, nextBlockStartsAt });

  if (run.isOvertime || now + leftMilliseconds <= nextStop) {
    return [];
  }

  const neededMinutes = Math.ceil(leftMilliseconds / MILLISECONDS_PER_MINUTE);
  const needText = `this needs ${formatEstimate(neededMinutes * SECONDS_PER_MINUTE)}`;
  return [toStopNote(run, needText, now)];
}

function toStopNote(
  { name, blockEndsAt, bufferMinutes, nextBlock }: StoppableRun,
  needText: string,
  now: number
): RunStopNote {
  if (blockEndsAt !== null && isEndFirst(blockEndsAt, bufferMinutes, nextBlock)) {
    const bufferText = bufferMinutes === 0 ? '' : `with a buffer of ${bufferMinutes} min, `;
    return {
      blockName: name,
      stopText: `ends in ${toWaitText(blockEndsAt - now)},`,
      needText: `${bufferText}${needText}`,
    };
  }

  const startsAt = nextBlock?.startsAt ?? now;
  return {
    blockName: nextBlock?.name ?? name,
    stopText: `starts in ${toWaitText(startsAt - now)},`,
    needText,
  };
}

function isEndFirst(endsAt: number, bufferMinutes: number, nextBlock: NextBlock | null): boolean {
  const lastStart = endsAt - bufferMinutes * MILLISECONDS_PER_MINUTE;
  return nextBlock === null || lastStart <= nextBlock.startsAt;
}

function toWaitText(milliseconds: number): string {
  const wholeMinutes = Math.floor(milliseconds / MILLISECONDS_PER_MINUTE);
  return wholeMinutes < 1 ? 'less than 1 min' : formatEstimate(wholeMinutes * SECONDS_PER_MINUTE);
}
