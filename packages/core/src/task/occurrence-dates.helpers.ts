import { Temporal } from 'temporal-polyfill';

import type { DueDatesRepeat, OccurrenceDatesInput } from './occurrence-dates.domain';
import {
  isWeekend,
  toDateAfterCompletion,
  toRuleCalendar,
  toRuleMoment,
} from './next-occurrence.helpers';
import { isRepeatComingDue } from './repeat-coming-due.helpers';
import type { CompletionRepeat, RepeatEnds } from './repeat.domain';

const mostRulePeriods = 200_000;

export function toOccurrenceDates(input: OccurrenceDatesInput): string[] {
  const { dueDate, repeat, lastDate } = input;

  if (repeat === null || !isRepeatComingDue({ due: { date: dueDate }, repeat })) {
    return [dueDate];
  }

  if (repeat.type === 'specificDates') {
    return [dueDate, ...repeat.dates.filter(date => date > dueDate && date <= lastDate)];
  }

  const { ends } = repeat;
  const isEndingFirst = ends.type === 'onDate' && ends.date < lastDate;
  const bounded = { ...input, lastDate: isEndingFirst ? ends.date : lastDate };
  const laterDates =
    repeat.type === 'completionDate'
      ? toDatesAfterCompletion(repeat, bounded)
      : toCalendarDates(repeat, bounded);
  const laterCount = toLaterCount(ends);
  return [dueDate, ...laterDates.slice(0, laterCount)];
}

function toLaterCount(ends: RepeatEnds): number {
  return ends.type === 'afterCount' ? ends.count - ends.completedCount - 1 : Infinity;
}

function toDatesAfterCompletion(
  repeat: CompletionRepeat,
  { dueDate, today, lastDate, toDay, toDueDate }: OccurrenceDatesInput
): string[] {
  const dates: string[] = [];
  const firstDay = toDay(dueDate);
  let completed = firstDay > today ? firstDay : today;
  let nextDay = toDateAfterCompletion(repeat, completed);
  let date = toDueDate(nextDay);

  while (date <= lastDate) {
    dates.push(date);
    const dueDay = toDay(date);
    const dayAfter = Temporal.PlainDate.from(completed).add({ days: 1 }).toString();
    completed = dueDay > dayAfter ? dueDay : dayAfter;
    nextDay = toDateAfterCompletion(repeat, completed);
    date = toDueDate(nextDay);
  }

  return dates;
}

function toCalendarDates(
  { rule, ifMissed }: DueDatesRepeat,
  { dueDate, today, lastDate, firstDayOfWeek, toDueDate }: OccurrenceDatesInput
): string[] {
  if (lastDate <= dueDate) {
    return [];
  }

  const dateToday = toDueDate(today);
  const isStayingOverdue = ifMissed === 'stayOverdue' && dateToday > dueDate;
  const lastCompleted = isStayingOverdue ? dateToday : dueDate;
  const skipsWeekends = rule.frequency === 'daily' && rule.skipWeekends;
  const calendar = toRuleCalendar(rule, dueDate, firstDayOfWeek);
  const first = toRuleMoment(dueDate);
  const last = toRuleMoment(lastDate);
  return calendar
    .with({ maxIterations: mostRulePeriods })
    .between(first, last, true)
    .map(moment => moment.toPlainDate().toString())
    .filter(date => date > lastCompleted && !(skipsWeekends && isWeekend(date)));
}
