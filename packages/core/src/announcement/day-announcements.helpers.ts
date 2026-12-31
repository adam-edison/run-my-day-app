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
  FreeTimeEnd,
} from './day-announcements.domain';
import { toFreeTimeEnd } from './free-time.helpers';

export const closedDay: AnnouncedDay = {
  outlook: null,
  isFree: false,
  blockRunIds: [],
  blockStarts: [],
  freeTime: [],
};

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

  if (outlook === null || elsewhere !== null) {
    return closedDay;
  }

  if (!isDaySettled(context, outlook, now)) {
    return day;
  }

  const isFree = !outlook.isReserved && !runs.some(isGoing);
  const blockRunIds = eventMemory.blocks.map(({ runId }) => runId);
  const followed = { ...closedDay, outlook, isFree, blockRunIds };

  if (day.outlook === null) {
    return followed;
  }

  const { blockStarts, hasNewStart } = followBlockStarts(day, context, outlook);
  const end = toFreeTimeEnd(outlook, background, now);
  const endBefore = toFreeTimeEnd({ ...day.outlook, today: outlook.today }, background, now);
  const isNews = !day.isFree || hasNewStart || end.endsAt !== endBefore.endsAt;
  const freeTime = isNews ? toFreeTimeNews(end, moment) : day.freeTime;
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

function toFreeTimeNews(
  { text }: FreeTimeEnd,
  { now, announcesFreeTime }: DayMoment
): DueAnnouncement[] {
  return announcesFreeTime ? [{ key: `free:${now}`, text, dueAt: now }] : [];
}

function followBlockStarts(
  day: AnnouncedDay,
  context: RunListContext,
  outlook: DayOutlook
): { blockStarts: DueAnnouncement[]; hasNewStart: boolean } {
  const saidKeys = day.blockStarts.map(({ key }) => key);
  const starts = listEmptyBlockStarts(context, outlook);
  const said = starts.filter(({ key }) => saidKeys.includes(key));
  const fresh = starts.filter(({ key }) => !day.blockRunIds.includes(key));
  const announced = fresh.filter(({ isAnnounced }) => isAnnounced);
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
    return kept.map(({ runId }) => ({ key: runId, text, dueAt: event.startsAt, isAnnounced }));
  });
}
