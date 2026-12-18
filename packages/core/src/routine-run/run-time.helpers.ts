import { Temporal } from 'temporal-polyfill';

import type { RoutineRunContext, RoutineRunState } from './routine-run.domain';

const MILLISECONDS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;

export function toCurrentEndsAt(
  context: Pick<RoutineRunContext, 'steps' | 'currentIndex' | 'currentStartedAt'>
): number {
  const step = context.steps[context.currentIndex];
  const estimateSeconds = step?.estimateSeconds ?? 0;
  return context.currentStartedAt + estimateSeconds * MILLISECONDS_PER_SECOND;
}

export function toRunEndText(
  state: Pick<RoutineRunState, 'steps' | 'currentIndex' | 'currentEndsAt' | 'timeZone'>,
  now: number
): string {
  const currentEndsAt = Math.max(state.currentEndsAt, now);
  const laterSteps = state.steps.slice(state.currentIndex + 1);
  const laterSeconds = laterSteps.reduce((sum, step) => sum + step.estimateSeconds, 0);
  const endsAt = currentEndsAt + laterSeconds * MILLISECONDS_PER_SECOND;
  const instant = Temporal.Instant.fromEpochMilliseconds(endsAt);
  const { hour, minute } = instant.toZonedDateTimeISO(state.timeZone);
  const minuteText = String(minute);
  return `${hour}:${minuteText.padStart(2, '0')}`;
}

export function toRealSeconds(elapsedMilliseconds: number): number {
  const seconds = Math.round(elapsedMilliseconds / MILLISECONDS_PER_SECOND);
  return Math.max(1, seconds);
}

export function toCountdownText(leftMilliseconds: number): string {
  const leftSeconds = Math.ceil(leftMilliseconds / MILLISECONDS_PER_SECOND);
  const totalSeconds = Math.max(0, leftSeconds);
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
