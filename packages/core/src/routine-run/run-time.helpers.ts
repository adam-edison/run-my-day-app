import { Temporal } from 'temporal-polyfill';

import { toClockText } from '../day-and-time/user-date.helpers';
import type { RoutineRunContext, RoutineRunState, RunStep } from './routine-run.domain';

const MILLISECONDS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;

export function toCurrentEndsAt(
  context: Pick<
    RoutineRunContext,
    'steps' | 'currentIndex' | 'currentStartedAt' | 'pausedMilliseconds'
  >
): number {
  const step = context.steps[context.currentIndex];
  const leftSeconds = step === undefined ? 0 : step.estimateSeconds - step.elapsedSeconds;
  const startedAt = context.currentStartedAt + context.pausedMilliseconds;
  return startedAt + leftSeconds * MILLISECONDS_PER_SECOND;
}

export function toSecondsLeft({
  estimateSeconds,
  elapsedSeconds,
}: Pick<RunStep, 'estimateSeconds' | 'elapsedSeconds'>): number {
  return Math.max(0, estimateSeconds - elapsedSeconds);
}

export function toRunEndText(
  state: Pick<RoutineRunState, 'steps' | 'currentIndex' | 'currentEndsAt' | 'timeZone'>,
  now: number
): string {
  const currentEndsAt = Math.max(state.currentEndsAt, now);
  const laterSteps = state.steps.slice(state.currentIndex + 1);
  const laterSeconds = laterSteps.reduce((sum, step) => sum + toSecondsLeft(step), 0);
  const endsAt = currentEndsAt + laterSeconds * MILLISECONDS_PER_SECOND;
  const instant = Temporal.Instant.fromEpochMilliseconds(endsAt);
  return toClockText(instant, state.timeZone);
}

export function toRealSeconds(elapsedMilliseconds: number): number {
  const seconds = Math.round(elapsedMilliseconds / MILLISECONDS_PER_SECOND);
  return Math.max(1, seconds);
}

export function toCountdownText(leftMilliseconds: number): string {
  const leftSeconds = Math.ceil(leftMilliseconds / MILLISECONDS_PER_SECOND);
  const totalSeconds = Math.max(0, leftSeconds);
  return toDurationText(totalSeconds);
}

export function toOvertimeText(overMilliseconds: number): string {
  const overSeconds = toOvertimeSeconds(overMilliseconds);
  return `+${toDurationText(overSeconds)}`;
}

export function toOvertimeLabel(overMilliseconds: number): string {
  const totalSeconds = toOvertimeSeconds(overMilliseconds);
  const hours = Math.floor(totalSeconds / SECONDS_PER_HOUR);
  const minutes = Math.floor((totalSeconds % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
  const seconds = totalSeconds % SECONDS_PER_MINUTE;
  const parts = [
    toUnitText(hours, 'hour'),
    toUnitText(minutes, 'minute'),
    toUnitText(seconds, 'second'),
  ].filter(part => part !== '');
  const amount = parts.length === 0 ? '0 seconds' : parts.join(' ');
  return `${amount} overtime`;
}

function toOvertimeSeconds(overMilliseconds: number): number {
  const overSeconds = Math.floor(overMilliseconds / MILLISECONDS_PER_SECOND);
  return Math.max(0, overSeconds);
}

function toUnitText(value: number, unit: string): string {
  if (value === 0) {
    return '';
  }

  return value === 1 ? `1 ${unit}` : `${value} ${unit}s`;
}

function toDurationText(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / SECONDS_PER_HOUR);
  const minutes = Math.floor((totalSeconds % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
  const secondsText = String(totalSeconds % SECONDS_PER_MINUTE);
  const seconds = secondsText.padStart(2, '0');

  if (hours === 0) {
    return `${minutes}:${seconds}`;
  }

  const minutesText = String(minutes);
  return `${hours}:${minutesText.padStart(2, '0')}:${seconds}`;
}
