import type { EventTime } from './block-schedule.domain';

export function isOnNow({ startsAt, endsAt }: EventTime, now: number): boolean {
  return startsAt <= now && endsAt > now;
}
