import type { BlockEvent } from '../block-run/block-schedule.domain';
import { toBlockAnnouncements } from '../block/block-announcements.helpers';
import { toClockText } from '../day-and-time/user-date.helpers';
import type { TimelineEvent } from '../day-timeline/day-timeline.domain';
import { isReached } from '../day-timeline/timeline-moment.helpers';
import { toStartedBlock } from '../routine-run/block-start.helpers';
import type { CalendarDay, CalendarMoment } from '../routine-run/calendar-following.domain';
import { listFirstStarts, toCalendarDay } from '../routine-run/calendar-following.helpers';
import { isSameEvent } from '../routine-run/event-memory.helpers';
import { toCurrentEndsAt, toViewEndsAt } from '../routine-run/run-time.helpers';
import type { SavedRun } from '../routine-run/saved-run.domain';
import { toBlockStartText, toFreeTimeText, toRestOfDayText } from './announcement-texts.helpers';
import type { DayMoment, DayTextSources } from './day-announcements.domain';
import { toFreeTimeEnd } from './free-time.helpers';
import { toPlannedAnnouncements } from './run-announcements.helpers';

export function toDayTexts(
  { blockLists: lists, dayOutlook, eventMemory, deviceTimeZone, background }: DayTextSources,
  { now, announcesFreeTime }: DayMoment
): string[] {
  if (lists === null || dayOutlook === null) {
    return [];
  }

  const moment = { lists, deviceTimeZone, busyTaskIds: [], openedAt: now, now };
  const day = toCalendarDay(moment, eventMemory.blocks);
  const { events, today, now: instant } = day.timeline;
  const later = events.filter(({ startsAt }) => !isReached(startsAt, instant));
  const eventsToday = later.filter(({ firstDate }) => firstDate === today);
  const eventsAfterToday = later.filter(({ firstDate }) => firstDate !== today);
  const awaited = day.schedule.eventsOnNow.filter(event =>
    eventMemory.blocks.every(kept => !isSameEvent(kept, event))
  );
  const texts = [
    ...awaited.flatMap(event => toBlockTexts(event, true, moment)),
    ...(announcesFreeTime ? [toFreeTimeEnd(dayOutlook, background, now).text] : []),
    ...eventsToday.flatMap(event => toEventTexts(event, day, { moment, announcesFreeTime })),
    ...(announcesFreeTime ? [toRestOfDayText()] : []),
    ...eventsAfterToday.flatMap(event => toEventTexts(event, day, { moment, announcesFreeTime })),
  ];
  return [...new Set(texts)];
}

function toEventTexts(
  event: TimelineEvent,
  day: CalendarDay,
  { moment, announcesFreeTime }: { moment: CalendarMoment; announcesFreeTime: boolean }
): string[] {
  const clockText = toClockText(event.startsAt, day.timeline.timeZone);
  const freeTimeText = toFreeTimeText(clockText, event.title);
  const blockTexts = listEventBlockTexts(event, day, moment);
  return announcesFreeTime ? [freeTimeText, ...blockTexts] : blockTexts;
}

function listEventBlockTexts(
  { id }: TimelineEvent,
  { schedule: { events, nextStartsAt } }: CalendarDay,
  moment: CalendarMoment
): string[] {
  const blockEvents = events.filter(({ eventId }) => eventId === id);
  return blockEvents.flatMap(event => toBlockTexts(event, event.startsAt === nextStartsAt, moment));
}

function toBlockTexts(event: BlockEvent, isNext: boolean, moment: CalendarMoment): string[] {
  const { blockId, blockName, startsAt, endsAt } = event;
  const block = moment.lists.blocks.find(({ id }) => id === blockId);
  const settings = toBlockAnnouncements(block ?? {});
  const started = isNext ? listRunsAtStart(event, moment) : [];

  if (isNext && started.length === 0) {
    return settings.announcesStart ? [toBlockStartText(blockName)] : [];
  }

  const steps = started.flatMap(run => run.steps);
  const [first] = started;
  const overbookedMinutes = first?.block?.announcements?.overbookedMinutes ?? 0;
  const place = { steps, currentIndex: 0, currentStartedAt: startsAt };
  const planned = toPlannedAnnouncements({
    phase: 'running',
    runId: event.eventId,
    name: blockName,
    announcesStart: false,
    announcesEnd: false,
    ...place,
    currentEndsAt: toCurrentEndsAt({ ...place, pausedMilliseconds: 0, extendedMilliseconds: 0 }),
    viewEndsAt: toViewEndsAt({ ...place, pausedMilliseconds: 0 }),
    pausedAt: null,
    pauseSeconds: null,
    openTaskIds: [],
    completedInnerRuns: [],
    background: [],
    blockEndsAt: endsAt,
    blockAnnouncements: { startedAt: startsAt, endSetAt: startsAt, overbookedMinutes, ...settings },
    isBlockRepeating: false,
    nextBlock: null,
  });
  return planned.map(({ text }) => text);
}

function listRunsAtStart(event: BlockEvent, moment: CalendarMoment): SavedRun[] {
  const atStart = { ...moment, now: event.startsAt };
  const ids = { createId: () => crypto.randomUUID() };
  return listFirstStarts(event, atStart).flatMap(
    start => toStartedBlock(start, atStart, ids).startedRuns
  );
}
