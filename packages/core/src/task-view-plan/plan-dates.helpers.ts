import { Temporal } from 'temporal-polyfill';

import { toCalendarMonth, toShiftedMonth, toWeekStart } from '../task/due-picker.helpers';
import type { PlanMoment, PlanPlace, PlanRange } from './task-view-plan.domain';

const daysPerWeek = 7;

const monthSpanDays = 35;

const yearSpanMonths = 12;

const monthTextLength = 7;

export function toShiftedDay(day: string, days: number): string {
  return Temporal.PlainDate.from(day).add({ days }).toString();
}

export function toMonthOfDay(day: string): string {
  return day.slice(0, monthTextLength);
}

export function toPlanRange(
  { span, move }: Pick<PlanPlace, 'span' | 'move'>,
  moment: Pick<PlanMoment, 'today' | 'firstDayOfWeek'>
): PlanRange {
  if (span === 'week') {
    const firstDay = toShiftedDay(moment.today, move * daysPerWeek);
    return toDayRange(firstDay, daysPerWeek);
  }

  if (span === 'month') {
    const today = Temporal.PlainDate.from(moment.today);
    const weekStart = toWeekStart(today, moment.firstDayOfWeek);
    const firstDay = weekStart.add({ days: move * monthSpanDays }).toString();
    return toDayRange(firstDay, monthSpanDays);
  }

  const thisMonth = toCalendarMonth(moment.today);
  const firstMonth = toShiftedMonth(thisMonth, move * yearSpanMonths);
  const monthAfter = toShiftedMonth(firstMonth, yearSpanMonths);
  return { firstDay: `${firstMonth}-01`, lastDay: toShiftedDay(`${monthAfter}-01`, -1) };
}

export function toDaysOfRange({ firstDay, lastDay }: PlanRange): string[] {
  const days: string[] = [];

  for (let day = firstDay; day <= lastDay; day = toShiftedDay(day, 1)) {
    days.push(day);
  }

  return days;
}

export function toMonthsOfRange({ firstDay }: PlanRange): string[] {
  const firstMonth = toMonthOfDay(firstDay);
  return Array.from({ length: yearSpanMonths }, (_, index) => toShiftedMonth(firstMonth, index));
}

function toDayRange(firstDay: string, length: number): PlanRange {
  return { firstDay, lastDay: toShiftedDay(firstDay, length - 1) };
}
