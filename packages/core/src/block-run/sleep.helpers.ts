import { isSleepTitle } from '../block/block-name.helpers';
import { sleepBlock } from '../block/block.domain';
import type { BlockEvent, EventTime, TitledEvent } from './block-schedule.domain';

const WARNING_MILLISECONDS = 30 * 60 * 1000;

export function isSleepEvent({ blockId }: Pick<BlockEvent, 'blockId'>): boolean {
  return blockId === sleepBlock.id;
}

export function isOnNow({ startsAt, endsAt }: EventTime, now: number): boolean {
  return startsAt <= now && endsAt > now;
}

export function listSleeps(events: TitledEvent[]): EventTime[] {
  const sleeps = events.filter(({ title }) => isSleepTitle(title));
  const times = sleeps.map(({ startsAt, endsAt }) => ({ startsAt, endsAt }));
  return times.sort((one, other) => one.startsAt - other.startsAt);
}

export function toAfterSleep(moment: number, sleeps: EventTime[]): number {
  return sleeps.reduce((after, sleep) => (isOnNow(sleep, after) ? sleep.endsAt : after), moment);
}

export function isDuringSleep(moment: number, sleeps: EventTime[]): boolean {
  return sleeps.some(sleep => isOnNow(sleep, moment));
}

export function toWarningStart({ startsAt }: EventTime): number {
  return startsAt - WARNING_MILLISECONDS;
}

export function listOverlapsWithNextSleep(events: TitledEvent[], now: number): TitledEvent[] {
  const sleeps = listSleeps(events);

  if (isDuringSleep(now, sleeps)) {
    return [];
  }

  const next = sleeps.filter(sleep => sleep.startsAt > now && toWarningStart(sleep) <= now);
  const others = events.filter(({ title }) => !isSleepTitle(title));
  return others.filter(event =>
    next.some(sleep => event.startsAt < sleep.endsAt && event.endsAt > sleep.startsAt)
  );
}
