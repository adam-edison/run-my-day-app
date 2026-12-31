import { formatEstimate } from '../task/task-estimate.helpers';
import type { RoutineRunContext, RoutineRunState } from './routine-run.domain';
import type { RunStep } from './run-step.domain';

const MILLISECONDS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;

export function toCurrentEndsAt(
  context: Pick<
    RoutineRunContext,
    'steps' | 'currentIndex' | 'currentStartedAt' | 'pausedMilliseconds' | 'extendedMilliseconds'
  >
): number {
  const step = context.steps[context.currentIndex];
  const neededSeconds = step === undefined ? 0 : toSecondsUntilEnd(step);
  const { currentStartedAt, pausedMilliseconds, extendedMilliseconds } = context;
  const neededMilliseconds = neededSeconds * MILLISECONDS_PER_SECOND;
  return currentStartedAt + pausedMilliseconds + neededMilliseconds + extendedMilliseconds;
}

export function toSecondsNeeded({
  estimateSeconds,
  elapsedSeconds = 0,
}: Pick<RunStep, 'estimateSeconds' | 'elapsedSeconds'>): number {
  return Math.max(0, estimateSeconds - elapsedSeconds);
}

export function toExpectedSeconds(
  step: Pick<RunStep, 'estimateSeconds' | 'elapsedSeconds' | 'viewSecondsLeft'>
): number {
  const { viewSecondsLeft = Number.POSITIVE_INFINITY } = step;
  const neededSeconds = toSecondsNeeded(step);
  return Math.min(neededSeconds, viewSecondsLeft);
}

export function isStoppedByView(
  step: Pick<RunStep, 'estimateSeconds' | 'elapsedSeconds' | 'viewSecondsLeft'>
): boolean {
  return toExpectedSeconds(step) < toSecondsNeeded(step);
}

export function toViewEndsAt({
  steps,
  currentIndex,
  currentStartedAt,
  pausedMilliseconds,
}: Pick<
  RoutineRunContext,
  'steps' | 'currentIndex' | 'currentStartedAt' | 'pausedMilliseconds'
>): number {
  const { viewSecondsLeft = Number.POSITIVE_INFINITY } = steps[currentIndex] ?? {};
  return currentStartedAt + pausedMilliseconds + viewSecondsLeft * MILLISECONDS_PER_SECOND;
}

export function toStepTimeLeft(
  state: Pick<RoutineRunState, 'currentCountsFrom' | 'currentEndsAt' | 'pausedAt'>,
  now: number
): number {
  return state.currentEndsAt - (state.pausedAt ?? Math.max(now, state.currentCountsFrom));
}

export function toRealSeconds(elapsedMilliseconds: number): number {
  const seconds = Math.round(elapsedMilliseconds / MILLISECONDS_PER_SECOND);
  return Math.max(1, seconds);
}

export function toStepTimeText(
  state: Pick<RoutineRunState, 'currentEndsAt' | 'pausedAt' | 'isOvertime'>,
  now: number
): string {
  const leftMilliseconds = state.currentEndsAt - (state.pausedAt ?? now);
  return state.isOvertime
    ? toOvertimeText(-leftMilliseconds)
    : `${toCountdownText(leftMilliseconds)} left`;
}

export function toMinutesLeftText(leftMilliseconds: number): string {
  const minutes = Math.ceil(leftMilliseconds / (MILLISECONDS_PER_SECOND * SECONDS_PER_MINUTE));
  return `${formatEstimate(Math.max(1, minutes) * SECONDS_PER_MINUTE)} left`;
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
  return `${toSpokenDuration(totalSeconds)} overtime`;
}

export function toTimeLeftLabel(leftMilliseconds: number): string {
  const leftSeconds = Math.ceil(leftMilliseconds / MILLISECONDS_PER_SECOND);
  const totalSeconds = Math.max(0, leftSeconds);
  return `${toSpokenDuration(totalSeconds)} left`;
}

export function toDurationText(totalSeconds: number): string {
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

export function toSpokenDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / SECONDS_PER_HOUR);
  const minutes = Math.floor((totalSeconds % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
  const seconds = totalSeconds % SECONDS_PER_MINUTE;
  const parts = [
    toUnitText(hours, 'hour'),
    toUnitText(minutes, 'minute'),
    toUnitText(seconds, 'second'),
  ].filter(part => part !== '');
  return parts.length === 0 ? '0 seconds' : parts.join(' ');
}

function toSecondsUntilEnd(step: RunStep): number {
  const { estimateSeconds, elapsedSeconds = 0, waitForDone } = step;
  return waitForDone ? estimateSeconds - elapsedSeconds : toSecondsNeeded(step);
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
