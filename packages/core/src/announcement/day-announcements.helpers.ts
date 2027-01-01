import { toBlockAnnouncements } from '../block/block-announcements.helpers';
import type { DayOutlook } from '../routine-run/day-outlook.domain';
import { isSameEvent } from '../routine-run/event-memory.helpers';
import { toRunPhase } from '../routine-run/routine-run-state.helpers';
import type { RunListContext, RunListSnapshot } from '../routine-run/run-list.domain';
import { isGoing } from '../routine-run/run-list-state.helpers';
import type {
  AnnouncementMoment,
  AnnouncementQueue,
  DueAnnouncement,
  FollowedPlace,
} from './announcement.domain';
import { followAnnouncements } from './announcement-queue.helpers';
import { toBlockStartText } from './announcement-texts.helpers';
import type {
  AnnouncedDay,
  DayMoment,
  EmptyBlockStart,
  FreeTimeChange,
  OpenedDay,
} from './day-announcements.domain';
import { toFreeTimeEnd } from './free-time.helpers';

const closedDay: AnnouncedDay = {
  isOpening: false,
  outlook: null,
  isFree: false,
  blockRunIds: [],
  blockStarts: [],
  freeTime: [],
};

export const openingDay: AnnouncedDay = { ...closedDay, isOpening: true };

const placeOutsideRuns: FollowedPlace = {
  currentIndex: 0,
  currentStartedAt: Number.NEGATIVE_INFINITY,
  pausedAt: null,
  pauseSeconds: null,
};

export function followDay(
  day: AnnouncedDay,
  { context }: RunListSnapshot,
  moment: DayMoment
): AnnouncedDay {
  const { now } = moment;
  const { dayOutlook: outlook, elsewhere, eventMemory, runs, background } = context;

  if (elsewhere !== null) {
    return closedDay;
  }

  if (outlook === null || !isDaySettled(context, outlook, now)) {
    return day;
  }

  const isFree = !outlook.isReserved && !runs.some(isGoing);
  const blockRunIds = eventMemory.blocks.map(({ runId }) => runId);
  const followed = { ...closedDay, outlook, isFree, blockRunIds };

  if (day.outlook === null && !day.isOpening) {
    return followed;
  }

  const before = toDayBefore(day, context, outlook);
  const { blockStarts, hasNewStart } = followBlockStarts(before, context, { outlook, now });
  const freeTime = followFreeTime(before, { outlook, background, hasNewStart }, moment);
  return isFree ? { ...followed, blockStarts, freeTime } : { ...followed, blockStarts };
}

export function followDayAnnouncements(
  queue: AnnouncementQueue,
  announced: DueAnnouncement[],
  moment: AnnouncementMoment & { freeAt: number }
): AnnouncementQueue {
  const keys = announced.map(({ key }) => key);
  const announcements = queue.announcements.filter(
    ({ key, play }) => keys.includes(key) || (play !== null && play.startsAt <= moment.now)
  );
  const current = { ...queue, announcements };
  return followAnnouncements(current, { announced, place: placeOutsideRuns }, moment);
}

function toDayBefore(
  day: AnnouncedDay,
  { restoredBlockRunIds }: RunListContext,
  outlook: DayOutlook
): OpenedDay {
  return day.outlook === null
    ? { ...day, outlook, isFree: true, blockRunIds: restoredBlockRunIds }
    : { ...day, outlook: day.outlook };
}

function followFreeTime(
  day: OpenedDay,
  { outlook, background, hasNewStart }: FreeTimeChange,
  { now, announcesFreeTime }: DayMoment
): DueAnnouncement[] {
  const end = toFreeTimeEnd(outlook, background, now);
  const endBefore = toFreeTimeEnd({ ...day.outlook, today: outlook.today }, background, now);

  if (day.isFree && !hasNewStart && end.endsAt === endBefore.endsAt) {
    return day.freeTime;
  }

  return announcesFreeTime ? [{ key: `free:${now}`, text: end.text, dueAt: now }] : [];
}

function followBlockStarts(
  day: AnnouncedDay,
  context: RunListContext,
  { outlook, now }: { outlook: DayOutlook; now: number }
): { blockStarts: DueAnnouncement[]; hasNewStart: boolean } {
  const starts = listEmptyBlockStarts(context, outlook);
  const startKeys = starts.map(({ key }) => key);
  const said = day.blockStarts.filter(({ key }) => startKeys.includes(key));
  const fresh = starts.filter(({ key }) => !day.blockRunIds.includes(key));
  const announced = fresh
    .filter(({ isAnnounced }) => isAnnounced)
    .map(({ key, text }) => ({ key, text, dueAt: now }));
  return { blockStarts: [...said, ...announced], hasNewStart: fresh.length > 0 };
}

function isDaySettled(
  { runs, eventMemory }: RunListContext,
  { blocksOnNow, laterEvents }: DayOutlook,
  now: number
): boolean {
  const isLoading = runs.some(({ snapshot }) => toRunPhase(snapshot) === 'loading');
  const isEventDue = laterEvents.some(({ startsAt }) => startsAt <= now);
  const areBlocksStarted = blocksOnNow.every(event =>
    eventMemory.blocks.some(kept => isSameEvent(kept, event))
  );
  return !isLoading && !isEventDue && areBlocksStarted;
}

function listEmptyBlockStarts(
  { eventMemory, blockLists }: RunListContext,
  { blocksOnNow }: DayOutlook
): EmptyBlockStart[] {
  return blocksOnNow.flatMap(event => {
    const kept = eventMemory.blocks.filter(block => isSameEvent(block, event) && !block.hasRun);
    const block = blockLists?.blocks.find(({ id }) => id === event.blockId);
    const { announcesStart: isAnnounced } = toBlockAnnouncements(block ?? {});
    const text = toBlockStartText(event.blockName);
    return kept.map(({ runId }) => ({ key: runId, text, isAnnounced }));
  });
}
