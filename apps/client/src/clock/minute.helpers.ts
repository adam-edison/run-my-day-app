import type { ClockClientInterface } from './clock.domain';

const minuteMilliseconds = 60_000;

export function readMinute(clock: ClockClientInterface): string {
  const minute = Math.floor(clock.now().getTime() / minuteMilliseconds) * minuteMilliseconds;
  return new Date(minute).toISOString();
}
