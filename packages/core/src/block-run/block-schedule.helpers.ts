import { type Block, sleepBlock } from '../block/block.domain';
import { findBlocksOfTitle, isSleepTitle } from '../block/block-name.helpers';
import type { TimelineEvent } from '../day-timeline/day-timeline.domain';
import type {
  BlockEvent,
  BlockSchedule,
  KnownBlocks,
  ScheduleChange,
  ScheduledRun,
  StartedEvent,
} from './block-schedule.domain';
import {
  isOnNow,
  listOverlapsWithNextSleep,
  listSleeps,
  toAfterSleep,
  toWarningStart,
} from './sleep.helpers';

export function toBlockSchedule(
  timelineEvents: TimelineEvent[],
  { blocks, startedEvents }: KnownBlocks,
  now: number
): BlockSchedule {
  const inCalendar = timelineEvents.map(({ id, title, startsAt, endsAt }) => ({
    eventId: id,
    title,
    startsAt: startsAt.epochMilliseconds,
    endsAt: endsAt.epochMilliseconds,
  }));
  const sleeps = listSleeps(inCalendar);
  const timed = inCalendar
    .map(event => {
      const ownBlocks = listOwnBlocks(blocks, event.title);
      const isStarted = ownBlocks.some(
        ({ id }) => id === sleepBlock.id || isStartedEvent(startedEvents, event.eventId, id)
      );
      const startsAt = isStarted ? event.startsAt : toAfterSleep(event.startsAt, sleeps);
      return { ...event, startsAt, ownBlocks };
    })
    .filter(({ startsAt, endsAt }) => startsAt < endsAt);
  const events = timed.flatMap(({ eventId, startsAt, endsAt, ownBlocks }) =>
    ownBlocks.map(({ id, name }) => ({ eventId, blockId: id, blockName: name, startsAt, endsAt }))
  );
  const blockStarts = events.map(event => event.startsAt);
  const edges = inCalendar.flatMap(event => [event.startsAt, event.endsAt]);
  const warningStarts = sleeps.map(toWarningStart);
  const [nextStartsAt = null] = listLater(blockStarts, now);
  const [nextChangeAt = null] = listLater([...edges, ...warningStarts], now);
  return {
    events,
    eventsOnNow: events.filter(event => isOnNow(event, now)),
    unmatchedOnNow: timed
      .filter(event => event.ownBlocks.length === 0 && isOnNow(event, now))
      .map(({ eventId, title, startsAt }) => ({ eventId, title, startsAt })),
    sleeps,
    overlapsWithNextSleep: listOverlapsWithNextSleep(inCalendar, now),
    nextStartsAt,
    nextChangeAt,
  };
}

export function toScheduleChanges(
  schedule: BlockSchedule,
  runs: ScheduledRun[],
  now: number
): ScheduleChange[] {
  const runChanges = runs.flatMap(run => toRunChanges(schedule, run, now));
  const started = schedule.eventsOnNow
    .filter(event => !runs.some(run => isRunOf(run, event)))
    .sort((first, second) => first.startsAt - second.startsAt)
    .map(event => ({ type: 'started' as const, event }));
  const ended = runChanges.filter(change => change.type === 'ended');
  const kept = runChanges.filter(change => change.type !== 'ended');
  return [...ended, ...kept, ...started];
}

function toRunChanges(schedule: BlockSchedule, run: ScheduledRun, now: number): ScheduleChange[] {
  const { runId, state } = run;
  const eventOnNow = schedule.eventsOnNow.find(event => isRunOf(run, event));

  if (eventOnNow === undefined) {
    const passed = schedule.events.find(event => isRunOf(run, event) && event.endsAt <= now);
    const endedAt = run.endsAt <= now ? (passed?.endsAt ?? now) : now;
    return state === 'going' ? [{ type: 'ended', runId, endedAt }] : [];
  }

  const { endsAt } = eventOnNow;

  if (state === 'cutOff') {
    return [{ type: 'extended', runId, endsAt }];
  }

  return endsAt === run.endsAt ? [] : [{ type: 'moved', runId, endsAt }];
}

function isRunOf(run: ScheduledRun, event: BlockEvent): boolean {
  return run.eventId === event.eventId && run.blockId === event.blockId;
}

function listOwnBlocks(blocks: Block[], title: string): Pick<Block, 'id' | 'name'>[] {
  return isSleepTitle(title) ? [sleepBlock] : findBlocksOfTitle(blocks, title).slice(0, 1);
}

function isStartedEvent(startedEvents: StartedEvent[], eventId: string, blockId: string): boolean {
  return startedEvents.some(started => started.eventId === eventId && started.blockId === blockId);
}

function listLater(moments: number[], now: number): number[] {
  const later = moments.filter(moment => moment > now);
  return later.sort((first, second) => first - second);
}
