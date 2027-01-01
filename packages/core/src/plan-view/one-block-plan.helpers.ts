import { findBlocksOfTitle } from '../block/block-name.helpers';
import { toFirstDayOfWeekAt, toShortDayName } from '../day-and-time/user-date.helpers';
import type { TimelineMoment } from '../day-timeline/day-timeline.domain';
import { isOnDate, toStartText } from '../day-timeline/timeline-moment.helpers';
import { toDayOfMonth } from '../task/due-picker.helpers';
import { formatEstimate } from '../task/task-estimate.helpers';
import { toDayCell, toPlanCells } from '../task-view-plan/plan-cells.helpers';
import { toDaysOfRange, toPlanRange } from '../task-view-plan/plan-dates.helpers';
import { toDayName, toDayTitle, toRangeTitle } from '../task-view-plan/plan-text.helpers';
import type { PlanCellSource } from '../task-view-plan/task-view-plan.domain';
import type {
  OneBlockContent,
  OneBlockDay,
  OneBlockPage,
  OneBlockPlace,
  OneBlockRange,
  OneBlockSource,
  OneBlockStart,
} from './one-block-plan.domain';
import {
  toDaysBetween,
  toLastReadDay,
  toReadEnd,
  toReadUntilText,
} from './plan-view-dates.helpers';
import { toPlanViewRow, toWholeMinutes, toWorkText } from './plan-view-page.helpers';
import type { PlannedEvent, PlanViewSource } from './plan-view.domain';

const daysPerWeek = 7;

export function toOneBlockPage(
  { input, timeline, planUntil }: PlanViewSource,
  blockId: string,
  place: OneBlockPlace
): OneBlockPage {
  const readEnd = toReadEnd(input.calendarRead, timeline);
  const range = toOneBlockRange(place, timeline, readEnd);
  const { move, isLast, lastOpenDay } = range;
  const planned = planUntil(lastOpenDay);
  const starts = planned.filter(({ block }) => block.id === blockId);
  const source = { input, timeline, blockId, starts };
  return {
    title: toRangeTitle(range, place.span),
    move,
    canMoveBack: move > 0,
    canMoveForward: !isLast,
    content: toContent(source, range, place),
    readUntilText: isLast ? toReadUntilText(readEnd, timeline) : null,
  };
}

function toOneBlockRange(
  { span, move }: OneBlockPlace,
  timeline: TimelineMoment,
  readEnd: string
): OneBlockRange {
  const { today, history, now } = timeline;
  const nowText = now.toString();
  const moment = { today, firstDayOfWeek: toFirstDayOfWeekAt(history, nowText) };
  const lastReadDay = toLastReadDay(timeline, readEnd);
  const first = toPlanRange({ span, move: 0 }, moment);
  const length = toDaysBetween(first.firstDay, first.lastDay) + 1;
  const lastMove = Math.floor(toDaysBetween(first.firstDay, lastReadDay) / length);
  const shownMove = Math.min(move, lastMove);
  const { firstDay, lastDay } = toPlanRange({ span, move: shownMove }, moment);
  return {
    firstDay,
    lastDay,
    move: shownMove,
    lastOpenDay: lastDay < lastReadDay ? lastDay : lastReadDay,
    isLast: shownMove === lastMove,
  };
}

function toContent(
  source: OneBlockSource,
  range: OneBlockRange,
  { span, chosenDay }: OneBlockPlace
): OneBlockContent {
  const { firstDay, lastOpenDay } = range;

  if (span === 'week') {
    const openDays = toDaysOfRange({ firstDay, lastDay: lastOpenDay });
    return { span, days: openDays.map(day => toOneBlockDay(source, day)) };
  }

  const { today } = source.timeline;
  const days = toDaysOfRange(range);
  const firstOpenDay = firstDay < today ? today : firstDay;
  const openDays = toDaysOfRange({ firstDay: firstOpenDay, lastDay: lastOpenDay });
  const chosenId = openDays.find(day => day === chosenDay) ?? firstOpenDay;
  const cells = days.map(day =>
    openDays.includes(day) ? toOpenCell(source, day) : toClosedCell(day)
  );
  return {
    span,
    weekdays: days.slice(0, daysPerWeek).map(toShortDayName),
    cells: toPlanCells(cells, { chosenId, today }),
    chosen: { ...toOneBlockDay(source, chosenId), title: toChosenTitle(source, chosenId) },
  };
}

function toOneBlockDay(source: OneBlockSource, date: string): OneBlockDay {
  const { today, timeZone } = source.timeline;
  return {
    date,
    name: toDayName(date, today),
    dayOfMonth: toDayOfMonth(date),
    isToday: date === today,
    emptyText: toNoStartText(source, date),
    starts: toStartsOnDay(source, date).map(start => toOneBlockStart(start, { date, timeZone })),
  };
}

function toOneBlockStart(
  { event, plannedSeconds, lengthSeconds, overMinutes, rows }: PlannedEvent,
  { date, timeZone }: { date: string; timeZone: string }
): OneBlockStart {
  return {
    key: `${date} ${event.id}`,
    time: toStartText(event.startsAt, timeZone),
    workText: `${toWorkText(plannedSeconds)} of ${toWorkText(lengthSeconds)}`,
    overMinutes,
    rows: rows.map(toPlanViewRow),
  };
}

function toOpenCell(source: OneBlockSource, day: string): PlanCellSource {
  const cell = toDayCell(day);
  const starts = toStartsOnDay(source, day);

  if (starts.length === 0) {
    const detail = toNoStartText(source, day).toLowerCase();
    return { ...cell, detail, seconds: null, timeTone: 'plain', isDisabled: false };
  }

  const seconds = toDaySeconds(starts);
  const timeText = formatEstimate(seconds);
  const isOver = starts.some(({ overMinutes }) => overMinutes > 0);
  return {
    ...cell,
    detail: isOver ? `${timeText}, overbooked` : timeText,
    seconds,
    timeTone: isOver ? 'over' : 'plain',
    isDisabled: false,
  };
}

function toClosedCell(day: string): PlanCellSource {
  const cell = toDayCell(day);
  return { ...cell, detail: null, seconds: null, timeTone: 'plain', isDisabled: true };
}

function toChosenTitle(source: OneBlockSource, day: string): string {
  const starts = toStartsOnDay(source, day);
  const title = toDayTitle(day);
  const seconds = toDaySeconds(starts);
  return starts.length === 0 ? title : `${title} · ${formatEstimate(seconds)}`;
}

function toStartsOnDay({ starts }: OneBlockSource, day: string): PlannedEvent[] {
  return starts.filter(({ event }) => isOnDate(event, day));
}

function toDaySeconds(starts: PlannedEvent[]): number {
  return starts.reduce((total, { plannedSeconds }) => total + toWholeMinutes(plannedSeconds), 0);
}

function toNoStartText({ input, timeline, blockId }: OneBlockSource, day: string): string {
  const { today, events } = timeline;
  const hadBlock = events.some(
    event => isOnDate(event, day) && findBlocksOfTitle(input.blocks, event.title)[0]?.id === blockId
  );
  return day === today && hadBlock ? 'Ended' : 'Not on this day';
}
