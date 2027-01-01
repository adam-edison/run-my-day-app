import { toBlockNameKey } from '../block/block-name.helpers';
import type { Block } from '../block/block.domain';
import { firstBlockProgress } from '../block-run/block-progress.helpers';
import { toBlockPlan } from '../block-run/block-plan.helpers';
import type { BlockEvent, BlockSchedule, ScheduledRun } from '../block-run/block-schedule.domain';
import { toBlockSchedule, toScheduleChanges } from '../block-run/block-schedule.helpers';
import { toRefreshedPlay } from '../block-run/block-refresh.helpers';
import { hasNewWork } from '../block-run/block-steps.helpers';
import { isSleepEvent } from '../block-run/sleep.helpers';
import { toBlockMoment } from '../block-run/view-entry.helpers';
import { toTimelineMoment } from '../day-timeline/timeline-moment.helpers';
import {
  hasStepsToPlay,
  listOverbookedMessages,
  toPlayableLists,
  toStartedBlock,
} from './block-start.helpers';
import type {
  BlockStart,
  CalendarDay,
  CalendarMoment,
  FollowedCalendar,
} from './calendar-following.domain';
import type { EventMemory, KeptBlock } from './event-memory.domain';
import { isSameEvent } from './event-memory.helpers';
import { toEventWarnings } from './event-warnings.helpers';
import type { RunIdsInterface } from './inner-run.domain';
import type { NextBlock } from './run-block.domain';
import { isAsleep, listGoingSleeps, toFollowedSleep } from './sleep-following.helpers';

const KEPT_MILLISECONDS = 48 * 60 * 60 * 1000;

export function toCalendarSchedule(
  moment: Omit<CalendarMoment, 'busyTaskIds' | 'openedAt'>,
  keptBlocks: KeptBlock[]
): BlockSchedule {
  return toCalendarDay(moment, keptBlocks).schedule;
}

export function toCalendarDay(
  { lists, deviceTimeZone, now }: Omit<CalendarMoment, 'busyTaskIds' | 'openedAt'>,
  keptBlocks: KeptBlock[]
): CalendarDay {
  const { calendarRead, dayAndTimeHistory, blocks } = lists;
  const timeline = toTimelineMoment({
    calendarRead,
    dayAndTimeHistory,
    deviceTimeZone,
    now: new Date(now).toISOString(),
    isRunGoing: false,
    dayRead: null,
  });
  const blocksAsStarted = toBlocksAsStarted(blocks, keptBlocks);
  const known = { blocks: blocksAsStarted, startedEvents: keptBlocks };
  return { timeline, schedule: toBlockSchedule(timeline.events, known, now) };
}

export function listNextBlocks({ events, nextStartsAt }: BlockSchedule): NextBlock[] {
  const next = events.filter(({ startsAt }) => startsAt === nextStartsAt);
  return next.map(({ blockName: name, startsAt }) => ({ name, startsAt })).slice(0, 1);
}

export function listBlockStarts(
  moment: CalendarMoment,
  { keptBlocks, after }: { keptBlocks: KeptBlock[]; after: number }
): number[] {
  const { events } = toCalendarSchedule(moment, keptBlocks);
  const started = events.filter(
    event =>
      event.startsAt > after &&
      event.startsAt < moment.now &&
      !keptBlocks.some(kept => isSameEvent(kept, event))
  );
  const played = started.filter(event => {
    const startMoment = { ...moment, now: event.startsAt };
    return (
      isSleepEvent(event) ||
      listFirstStarts(event, startMoment).some(start => hasStepsToPlay(start, startMoment))
    );
  });
  return played.map(({ startsAt }) => startsAt).sort((one, other) => one - other);
}

export function toFollowedCalendar(
  moment: CalendarMoment,
  { memory, goingRunIds }: { memory: EventMemory; goingRunIds: string[] },
  ids: RunIdsInterface
): FollowedCalendar {
  const { now } = moment;
  const schedule = toCalendarSchedule(moment, memory.blocks);
  const goingIds = [...goingRunIds, ...listGoingSleeps(memory).map(({ runId }) => runId)];
  const scheduled = memory.blocks.map(kept => toScheduledRun(kept, goingIds));
  const changes = toScheduleChanges(schedule, scheduled, now);
  const {
    started: startedSleeps,
    endedRunIds,
    ...sleep
  } = toFollowedSleep(schedule, { memory, changes }, { ...moment, ids });
  const newEvents = changes.flatMap(change => (change.type === 'started' ? [change.event] : []));
  const continued = changes.flatMap(change => (change.type === 'extended' ? [change.runId] : []));
  const possibleStarts = [
    ...memory.blocks.flatMap(kept => listKeptStarts(kept, { schedule, continued }, moment)),
    ...newEvents.flatMap(event => listFirstStarts(event, moment)),
  ];
  const starts = isAsleep(schedule) ? [] : possibleStarts;
  const started = starts
    .sort((one, other) => one.event.startsAt - other.event.startsAt)
    .map(start => toStartedBlock(start, moment, ids));
  const startedBlocks = started.map(({ start, runId, startedRuns, play }): KeptBlock => {
    const { eventId, blockId, blockName, endsAt } = start.event;
    const isGoing = startedRuns.length > 0;
    const state = isGoing ? 'going' : 'finished';
    const hasRun = start.hasRun || isGoing;
    return { eventId, blockId, blockName, endsAt, runId, state, hasRun, play };
  });
  const added = [...startedSleeps, ...startedBlocks];
  const others = memory.blocks
    .filter(kept => !added.some(block => isSameEvent(block, kept)))
    .map(kept =>
      endedRunIds.includes(kept.runId) ? { ...kept, state: 'finished' as const } : kept
    );
  const { toldEventIds, messages } = toEventWarnings(schedule, memory, moment);
  return {
    endings: changes.flatMap(change =>
      change.type === 'ended' ? [{ runId: change.runId, endedAt: change.endedAt }] : []
    ),
    startedRuns: started.flatMap(({ startedRuns }) => startedRuns),
    memory: {
      blocks: [...listRememberedBlocks(others, schedule, now), ...added],
      toldEventIds,
    },
    messages: [...messages, ...started.flatMap(listOverbookedMessages)],
    sleep,
  };
}

export function listFirstStarts(event: BlockEvent, moment: CalendarMoment): BlockStart[] {
  return listPlans(event, moment).map(plan => ({
    event,
    play: { plan, progress: firstBlockProgress },
    hasRun: false,
  }));
}

function toBlocksAsStarted(blocks: Block[], keptBlocks: KeptBlock[]): Block[] {
  const going = keptBlocks.filter(({ state }) => state === 'going');
  const goingNames = going.map(({ blockName }) => toBlockNameKey(blockName));
  return blocks.flatMap(block => {
    const kept = going.find(({ blockId }) => blockId === block.id);

    if (kept !== undefined) {
      return [{ ...block, name: kept.blockName, isArchived: false }];
    }

    const nameKey = toBlockNameKey(block.name);
    return goingNames.includes(nameKey) ? [] : [block];
  });
}

function toScheduledRun(
  { runId, eventId, blockId, endsAt, state }: KeptBlock,
  goingRunIds: string[]
): ScheduledRun {
  const isLost = state === 'going' && !goingRunIds.includes(runId);
  return { runId, eventId, blockId, endsAt, state: isLost ? 'cutOff' : state };
}

function listKeptStarts(
  kept: KeptBlock,
  { schedule, continued }: { schedule: BlockSchedule; continued: string[] },
  moment: CalendarMoment
): BlockStart[] {
  const { state, runId, hasRun, play } = kept;
  const event = schedule.eventsOnNow.find(candidate => isSameEvent(kept, candidate));

  if (event === undefined) {
    return [];
  }

  const now = new Date(moment.now).toISOString();
  const lists = { ...toPlayableLists(moment.lists, moment), now };

  if (continued.includes(runId)) {
    return [{ event, play: toRefreshedPlay(play, lists), hasRun }];
  }

  if (state !== 'finished') {
    return [];
  }

  return listPlans(event, moment).flatMap(plan => {
    const fresh = { plan, progress: play.progress };
    const blockMoment = toBlockMoment(plan, lists);
    const isNew = hasNewWork(fresh, blockMoment);
    return isNew ? [{ event, play: fresh, hasRun }] : [];
  });
}

function listPlans({ blockId }: BlockEvent, { lists }: CalendarMoment) {
  const own = lists.blocks.filter(({ id }) => id === blockId);
  return own.map(block => toBlockPlan(block, lists));
}

function listRememberedBlocks(
  blocks: KeptBlock[],
  { events }: BlockSchedule,
  now: number
): KeptBlock[] {
  const moved = blocks.map(kept => {
    const event = events.find(candidate => isSameEvent(kept, candidate));
    return event === undefined ? kept : { ...kept, endsAt: event.endsAt };
  });
  return moved.filter(({ endsAt }) => endsAt + KEPT_MILLISECONDS > now);
}
