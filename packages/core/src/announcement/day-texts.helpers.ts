import type { BlockEvent } from '../block-run/block-schedule.domain';
import { listStepsAhead } from '../block-run/block-steps.helpers';
import { isSleepEvent } from '../block-run/sleep.helpers';
import { toBlockMoment } from '../block-run/view-entry.helpers';
import { toBlockAnnouncements } from '../block/block-announcements.helpers';
import { toClockText } from '../day-and-time/user-date.helpers';
import type { TimelineEvent } from '../day-timeline/day-timeline.domain';
import { isReached } from '../day-timeline/timeline-moment.helpers';
import { toPlayableLists, toStartedBlock } from '../routine-run/block-start.helpers';
import type {
  BlockStart,
  CalendarDay,
  CalendarMoment,
} from '../routine-run/calendar-following.domain';
import { listFirstStarts, toCalendarDay } from '../routine-run/calendar-following.helpers';
import { isSameEvent } from '../routine-run/event-memory.helpers';
import { toCurrentEndsAt, toViewEndsAt } from '../routine-run/run-time.helpers';
import type { RunStep } from '../routine-run/run-step.domain';
import type { SavedRun } from '../routine-run/saved-run.domain';
import { isSpoken } from '../task/start-sound.helpers';
import { toBlockStartText, toFreeTimeText, toRestOfDayText } from './announcement-texts.helpers';
import type { DayMoment, DayTextPart, DayTextSources } from './day-announcements.domain';
import { toFreeTimeEnd } from './free-time.helpers';
import { toPlannedAnnouncements } from './run-announcements.helpers';

const MILLISECONDS_PER_SECOND = 1000;

export function listDayTexts(
  { blockLists: lists, dayOutlook, eventMemory, deviceTimeZone, background }: DayTextSources,
  { now, announcesFreeTime }: DayMoment
): DayTextPart[] {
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
  const settings = { moment, announcesFreeTime };
  const freeTimeTexts = announcesFreeTime ? [toFreeTimeEnd(dayOutlook, background, now).text] : [];
  const restOfDayTexts = announcesFreeTime ? [toRestOfDayText()] : [];
  return [
    ...awaited.map(event => () => toBlockTexts(event, moment)),
    freeTimeTexts,
    ...eventsToday.map(event => () => toEventTexts(event, day, settings)),
    restOfDayTexts,
    ...eventsAfterToday.map(event => () => toEventTexts(event, day, settings)),
  ];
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
  { schedule: { events } }: CalendarDay,
  moment: CalendarMoment
): string[] {
  const blockEvents = events.filter(event => event.eventId === id && !isSleepEvent(event));
  return blockEvents.flatMap(event => toBlockTexts(event, moment));
}

function toBlockTexts(event: BlockEvent, moment: CalendarMoment): string[] {
  const { blockId, blockName, startsAt, endsAt } = event;
  const block = moment.lists.blocks.find(({ id }) => id === blockId);
  const settings = toBlockAnnouncements(block ?? {});
  const atStart = { ...moment, now: startsAt };
  const starts = listFirstStarts(event, atStart);
  const [first] = starts.flatMap(start => listRunsAtStart(start, atStart));

  if (first === undefined) {
    return settings.announcesStart ? [toBlockStartText(blockName)] : [];
  }

  const steps = starts.flatMap(start => listStepsThatFit(start, atStart));
  const overbookedMinutes = first.block?.announcements?.overbookedMinutes ?? 0;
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
  return planned.filter(isSpoken).map(({ text }) => text);
}

function listStepsThatFit({ event, play }: BlockStart, atStart: CalendarMoment): RunStep[] {
  const { startsAt, endsAt } = event;
  const lists = toPlayableLists(atStart.lists, atStart);
  const now = new Date(startsAt).toISOString();
  const availableSeconds = (endsAt - startsAt) / MILLISECONDS_PER_SECOND;
  const blockMoment = toBlockMoment(play.plan, { ...lists, now });
  return listStepsAhead(play, blockMoment, availableSeconds);
}

function listRunsAtStart(start: BlockStart, atStart: CalendarMoment): SavedRun[] {
  const ids = { createId: () => crypto.randomUUID() };
  return toStartedBlock(start, atStart, ids).startedRuns;
}
