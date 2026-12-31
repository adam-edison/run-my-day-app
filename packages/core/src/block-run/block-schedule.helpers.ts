import type { Block } from '../block/block.domain';
import { findBlocksOfTitle } from '../block/block-name.helpers';
import type { TimelineEvent } from '../day-timeline/day-timeline.domain';
import type {
  BlockEvent,
  BlockSchedule,
  ScheduleChange,
  ScheduledRun,
} from './block-schedule.domain';

export function toBlockSchedule(
  timelineEvents: TimelineEvent[],
  blocks: Block[],
  now: number
): BlockSchedule {
  const timed = timelineEvents.map(({ id, title, startsAt, endsAt }) => ({
    eventId: id,
    title,
    startsAt: startsAt.epochMilliseconds,
    endsAt: endsAt.epochMilliseconds,
    ownBlocks: findBlocksOfTitle(blocks, title).slice(0, 1),
  }));
  const events = timed.flatMap(({ eventId, startsAt, endsAt, ownBlocks }) =>
    ownBlocks.map(({ id, name }) => ({ eventId, blockId: id, blockName: name, startsAt, endsAt }))
  );
  const blockStarts = events.map(event => event.startsAt);
  const edges = timed.flatMap(event => [event.startsAt, event.endsAt]);
  const [nextStartsAt = null] = listLater(blockStarts, now);
  const [nextChangeAt = null] = listLater(edges, now);
  return {
    events,
    eventsOnNow: events.filter(event => isOnNow(event, now)),
    unmatchedOnNow: timed
      .filter(event => event.ownBlocks.length === 0 && isOnNow(event, now))
      .map(({ eventId, title, startsAt }) => ({ eventId, title, startsAt })),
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

function isOnNow({ startsAt, endsAt }: Pick<BlockEvent, 'startsAt' | 'endsAt'>, now: number) {
  return startsAt <= now && endsAt > now;
}

function listLater(moments: number[], now: number): number[] {
  const later = moments.filter(moment => moment > now);
  return later.sort((first, second) => first - second);
}
