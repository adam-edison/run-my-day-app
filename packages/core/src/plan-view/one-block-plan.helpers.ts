import { findBlocksOfTitle } from '../block/block-name.helpers';
import { toFirstDayOfWeekAt, toShortDayName } from '../day-and-time/user-date.helpers';
import type { TimelineMoment } from '../day-timeline/day-timeline.domain';
import { isOnDate, toStartText } from '../day-timeline/timeline-moment.helpers';
import { formatEstimate } from '../task/task-estimate.helpers';
import { toDayCell, toPlanCells } from '../task-view-plan/plan-cells.helpers';
import { toDaysOfRange, toPlanRange } from '../task-view-plan/plan-dates.helpers';
import { toDayName, toRangeTitle, toShortDate } from '../task-view-plan/plan-text.helpers';
import type { PlanCellSource } from '../task-view-plan/task-view-plan.domain';
import type {
  OneBlockContent,
  OneBlockPage,
  OneBlockPlace,
  OneBlockRange,
  OneBlockRow,
  OneBlockSource,
  OneBlockSection,
} from './one-block-plan.domain';
import {
  toDaysBetween,
  toLastReadDay,
  toReadEnd,
  toReadUntilText,
} from './plan-view-dates.helpers';
import { toPlanViewRow, toWholeMinutes } from './plan-view-page.helpers';
import type { PlannedEvent, PlannedRow, PlanViewSource } from './plan-view.domain';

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
    ...toContent(source, range, place),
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
    return { calendar: null, sections: openDays.flatMap(day => toStartSections(source, day)) };
  }

  const { today } = source.timeline;
  const days = toDaysOfRange(range);
  const firstOpenDay = firstDay < today ? today : firstDay;
  const openDays = toDaysOfRange({ firstDay: firstOpenDay, lastDay: lastOpenDay });
  const chosenId = openDays.find(day => day === chosenDay) ?? firstOpenDay;
  const cells = days.map(day =>
    openDays.includes(day) ? toOpenCell(source, day) : toClosedCell(day)
  );
  const chosenSections = toStartSections(source, chosenId);
  return {
    calendar: {
      weekdays: days.slice(0, daysPerWeek).map(toShortDayName),
      cells: toPlanCells(cells, { chosenId, today }),
    },
    sections: chosenSections.length === 0 ? [toNoStartSection(source, chosenId)] : chosenSections,
  };
}

function toStartSections(source: OneBlockSource, date: string): OneBlockSection[] {
  return toStartsOnDay(source, date).map(start => toStartSection(start, date, source.timeline));
}

function toStartSection(
  { event, overMinutes, rows, rowsNotReached }: PlannedEvent,
  date: string,
  { today, timeZone }: TimelineMoment
): OneBlockSection {
  const extraRows = overMinutes > 0 ? rowsNotReached : [];
  const shownRows = [
    ...rows.map(row => toOneBlockRow(row, true)),
    ...extraRows.map(row => toOneBlockRow(row, false)),
  ];
  return {
    key: `${date} ${event.id}`,
    title: toSectionTitle(date, today),
    isToday: date === today,
    time: toStartText(event.startsAt, timeZone),
    noteText: shownRows.length === 0 && overMinutes === 0 ? 'nothing to do' : null,
    overMinutes,
    rows: shownRows,
  };
}

function toNoStartSection(source: OneBlockSource, date: string): OneBlockSection {
  const { today } = source.timeline;
  return {
    key: date,
    title: toSectionTitle(date, today),
    isToday: date === today,
    time: null,
    noteText: toNoStartText(source, date),
    overMinutes: 0,
    rows: [],
  };
}

function toSectionTitle(date: string, today: string): string {
  return `${toDayName(date, today)}, ${toShortDate(date)}`;
}

function toOneBlockRow(row: PlannedRow, doesFit: boolean): OneBlockRow {
  return { ...toPlanViewRow({ ...row, plannedSeconds: row.neededSeconds }), doesFit };
}

function toShownSeconds({ overMinutes, workSeconds, plannedSeconds }: PlannedEvent): number {
  return overMinutes > 0 ? workSeconds : plannedSeconds;
}

function toOpenCell(source: OneBlockSource, day: string): PlanCellSource {
  const cell = toDayCell(day);
  const starts = toStartsOnDay(source, day);

  if (starts.length === 0) {
    const detail = toNoStartText(source, day);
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

function toStartsOnDay({ starts }: OneBlockSource, day: string): PlannedEvent[] {
  return starts.filter(({ event }) => isOnDate(event, day));
}

function toDaySeconds(starts: PlannedEvent[]): number {
  const startSeconds = starts.map((start, index) => {
    const isLast = index === starts.length - 1;
    return isLast ? toShownSeconds(start) : start.plannedSeconds;
  });
  return startSeconds.reduce((total, seconds) => total + toWholeMinutes(seconds), 0);
}

function toNoStartText({ input, timeline, blockId }: OneBlockSource, day: string): string {
  const { today, events } = timeline;
  const hadBlock = events.some(
    event => isOnDate(event, day) && findBlocksOfTitle(input.blocks, event.title)[0]?.id === blockId
  );
  return day === today && hadBlock ? 'ended' : 'not on this day';
}
