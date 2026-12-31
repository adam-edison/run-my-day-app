import type { RunStep } from '../routine-run/run-step.domain';
import { toSecondsNeeded } from '../routine-run/run-time.helpers';
import type { BlockLength, RunStops } from './block-plan.domain';

const MILLISECONDS_PER_MINUTE = 60_000;
const SECONDS_PER_MINUTE = 60;

export function toNextStop({ blockEndsAt, bufferMinutes, nextBlockStartsAt }: RunStops): number {
  const noStop = Number.POSITIVE_INFINITY;
  const lastStart = (blockEndsAt ?? noStop) - bufferMinutes * MILLISECONDS_PER_MINUTE;
  return Math.min(lastStart, nextBlockStartsAt ?? noStop);
}

export function isBlockEndFirst({
  blockEndsAt,
  bufferMinutes,
  nextBlockStartsAt,
}: RunStops): boolean {
  const lastStart = toNextStop({ blockEndsAt, bufferMinutes, nextBlockStartsAt: null });
  return blockEndsAt !== null && lastStart <= (nextBlockStartsAt ?? lastStart);
}

export function isIntoBuffer(stops: RunStops, stepEndsAt: number): boolean {
  const hasBuffer = stops.bufferMinutes > 0 && isBlockEndFirst(stops);
  return hasBuffer && stepEndsAt > toNextStop(stops);
}

export function toWorkSeconds(steps: RunStep[]): number {
  const foreground = steps.filter(step => step.runsInBackground !== true);
  return foreground.reduce((total, step) => total + toSecondsNeeded(step), 0);
}

export function toOverbookedMinutes(
  steps: RunStep[],
  { startsAt, endsAt, bufferMinutes }: BlockLength
): number {
  const lengthMinutes = (endsAt - startsAt) / MILLISECONDS_PER_MINUTE;
  const roomMinutes = Math.max(0, lengthMinutes - bufferMinutes);
  const workMinutes = toWorkSeconds(steps) / SECONDS_PER_MINUTE;
  const overMinutes = Math.ceil(workMinutes - roomMinutes);
  return Math.max(0, overMinutes);
}
