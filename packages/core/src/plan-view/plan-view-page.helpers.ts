import { findBlocksOfTitle } from '../block/block-name.helpers';
import type { TimelineMoment } from '../day-timeline/day-timeline.domain';
import { isOnDate, isReached, toStartText } from '../day-timeline/timeline-moment.helpers';
import { formatEstimate } from '../task/task-estimate.helpers';
import { toDayTitle } from '../task-view-plan/plan-text.helpers';
import { toReadEnd, toReadUntilText, toShownPlanDays } from './plan-view-dates.helpers';
import type {
  PlannedEvent,
  PlannedRow,
  PlanViewBlock,
  PlanViewDay,
  PlanViewMoment,
  PlanViewPage,
  PlanViewPlace,
  PlanViewRow,
  PlanViewSource,
} from './plan-view.domain';

const secondsPerMinute = 60;

export function toPlanViewPage(
  { input, timeline, planUntil }: PlanViewSource,
  place: PlanViewPlace
): PlanViewPage {
  const readEnd = toReadEnd(input.calendarRead, timeline);
  const { title, move, isLast, days } = toShownPlanDays(place, timeline, readEnd);
  const planned = planUntil(days.at(-1) ?? timeline.today);
  const { now, timeZone } = timeline;
  const current = planned.findLast(({ event }) => isReached(event.startsAt, now));
  const isOverbookedList = place.span === 'overbooked';
  const allDays = days.map(date => ({
    date,
    title: toDayTitle(date),
    emptyText: toEmptyText(date, input, timeline),
    blocks: planned
      .filter(({ event }) => isOnDate(event, date))
      .map(one => toDayBlock(one, { date, timeZone, isNow: one === current })),
  }));
  return {
    title,
    move,
    canMoveBack: move > 0,
    canMoveForward: !isOverbookedList && !isLast,
    days: isOverbookedList ? toOverbookedDays(allDays) : allDays,
    emptyText: isOverbookedList ? toNoneOverbookedText(isLast) : (allDays[0]?.emptyText ?? ''),
    readUntilText: isLast ? toReadUntilText(readEnd, timeline) : null,
  };
}

export function toWorkText(seconds: number): string {
  const wholeMinutes = toWholeMinutes(seconds);
  return formatEstimate(wholeMinutes);
}

export function toWholeMinutes(seconds: number): number {
  return Math.ceil(seconds / secondsPerMinute) * secondsPerMinute;
}

export function toPlanViewRow({ plannedSeconds, neededSeconds, ...row }: PlannedRow): PlanViewRow {
  const plannedWhole = Math.ceil(plannedSeconds);
  const neededWhole = Math.ceil(neededSeconds);
  const plannedText = formatEstimate(plannedWhole);
  const isWhole = plannedSeconds >= neededSeconds;
  const timeText = isWhole ? plannedText : `${plannedText} of ${formatEstimate(neededWhole)}`;
  return { ...row, timeText };
}

function toOverbookedDays(days: PlanViewDay[]): PlanViewDay[] {
  const overbooked = days.map(day => ({
    ...day,
    blocks: day.blocks.filter(({ overMinutes }) => overMinutes > 0),
  }));
  return overbooked.filter(({ blocks }) => blocks.length > 0);
}

function toNoneOverbookedText(isReadEndShown: boolean): string {
  return isReadEndShown
    ? 'No block has too much work.'
    : 'No block has too much work in the next 7 days.';
}

function toDayBlock(
  { event, block, plannedSeconds, lengthSeconds, overMinutes, rows }: PlannedEvent,
  { date, timeZone, isNow }: { date: string; timeZone: string; isNow: boolean }
): PlanViewBlock {
  return {
    key: `${date} ${event.id}`,
    blockId: block.id,
    time: toStartText(event.startsAt, timeZone),
    name: block.name,
    workText: `${toWorkText(plannedSeconds)} of ${toWorkText(lengthSeconds)}`,
    overMinutes,
    isNow,
    rows: rows.map(toPlanViewRow),
  };
}

function toEmptyText(
  date: PlanViewDay['date'],
  { blocks }: PlanViewMoment,
  { today, events }: TimelineMoment
): string {
  const hadBlock = events.some(
    event => isOnDate(event, date) && findBlocksOfTitle(blocks, event.title).length > 0
  );
  return date === today && hadBlock ? 'No more blocks today.' : 'No blocks on this day.';
}
