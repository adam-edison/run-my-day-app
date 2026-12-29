import type { RunStep } from '../routine-run/routine-run.domain';
import { toSecondsNeeded } from '../routine-run/run-time.helpers';
import type { BlockLength, RunStops } from './block-plan.domain';

const MILLISECONDS_PER_SECOND = 1000;
const MILLISECONDS_PER_MINUTE = 60_000;
const SECONDS_PER_MINUTE = 60;

export function toNextStop({ blockEndsAt, bufferMinutes, nextBlockStartsAt }: RunStops): number {
  const noStop = Number.POSITIVE_INFINITY;
  const lastStart = (blockEndsAt ?? noStop) - bufferMinutes * MILLISECONDS_PER_MINUTE;
  return Math.min(lastStart, nextBlockStartsAt ?? noStop);
}

export function isStepFitting(
  step: Pick<RunStep, 'estimateSeconds' | 'elapsedSeconds'>,
  stops: RunStops,
  now: number
): boolean {
  const neededMilliseconds = toSecondsNeeded(step) * MILLISECONDS_PER_SECOND;
  return now + neededMilliseconds <= toNextStop(stops);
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
