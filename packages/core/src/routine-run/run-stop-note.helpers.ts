import { isBlockEndFirst, toNextStop } from '../block-run/block-room.helpers';
import { formatEstimate } from '../task/task-estimate.helpers';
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
  const nextBlockStartsAt = nextBlock?.startsAt ?? null;

  if (blockEndsAt !== null && isBlockEndFirst({ blockEndsAt, bufferMinutes, nextBlockStartsAt })) {
    const bufferText = bufferMinutes === 0 ? '' : `with a buffer of ${bufferMinutes} min, `;
    return {
      blockName: name,
      stopText: `ends in ${toWaitText(blockEndsAt - now)},`,
      needText: `${bufferText}${needText}`,
    };
  }

  const startsAt = nextBlockStartsAt ?? now;
  return {
    blockName: nextBlock?.name ?? name,
    stopText: `starts in ${toWaitText(startsAt - now)},`,
    needText,
  };
}

function toWaitText(milliseconds: number): string {
  const wholeMinutes = Math.floor(milliseconds / MILLISECONDS_PER_MINUTE);
  return wholeMinutes < 1 ? 'less than 1 min' : formatEstimate(wholeMinutes * SECONDS_PER_MINUTE);
}
