import type { RunStep } from '../routine-run/run-step.domain';
import { toExpectedSeconds } from '../routine-run/run-time.helpers';
import type { BlockLength, RunStops } from './block-plan.domain';

const MILLISECONDS_PER_MINUTE = 60_000;
const MILLISECONDS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;

export function toNextStop({ blockEndsAt, bufferMinutes, nextBlockStartsAt }: RunStops): number {
  const noStop = Number.POSITIVE_INFINITY;
  const lastStart = (blockEndsAt ?? noStop) - bufferMinutes * MILLISECONDS_PER_MINUTE;
  return Math.min(lastStart, nextBlockStartsAt ?? noStop);
}

export function toWorkSeconds(steps: RunStep[]): number {
  const foreground = steps.filter(step => step.runsInBackground !== true);
  return foreground.reduce((total, step) => total + toExpectedSeconds(step), 0);
}

export function isFromView({ viewName }: Pick<RunStep, 'viewName'>): boolean {
  return viewName !== undefined;
}

export function toMissedSeconds(steps: RunStep[], roomSeconds: number): number {
  let leftSeconds = roomSeconds;
  let missedSeconds = 0;

  for (const step of steps) {
    const neededSeconds = toWorkSeconds([step]);
    const fittingSeconds = Math.min(neededSeconds, leftSeconds);
    leftSeconds -= fittingSeconds;
    missedSeconds += isFromView(step) ? 0 : neededSeconds - fittingSeconds;
  }

  return missedSeconds;
}

export function toOverbookedMinutes(
  steps: RunStep[],
  { startsAt, endsAt, bufferMinutes }: BlockLength
): number {
  const lengthSeconds = (endsAt - startsAt) / MILLISECONDS_PER_SECOND;
  const roomSeconds = Math.max(0, lengthSeconds - bufferMinutes * SECONDS_PER_MINUTE);
  const missedSeconds = toMissedSeconds(steps, roomSeconds);
  return Math.ceil(missedSeconds / SECONDS_PER_MINUTE);
}
