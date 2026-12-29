import { Temporal } from 'temporal-polyfill';

import type {
  CompletionRepeat,
  DueDatesRepeat,
  OccurrenceDatesInput,
} from './occurrence-dates.domain';
import { isWeekend, toRuleCalendar, toRuleMoment } from './next-occurrence.helpers';
import { isRepeatComingDue } from './repeat-coming-due.helpers';
import type { RepeatEnds } from './repeat.domain';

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
  { interval, unit }: CompletionRepeat,
  { dueDate, today, lastDate }: OccurrenceDatesInput
): string[] {
  const dates: string[] = [];
  const completed = Temporal.PlainDate.from(dueDate > today ? dueDate : today);
  let next = completed.add({ [unit]: interval });
  let date = next.toString();

  while (date <= lastDate) {
    dates.push(date);
    next = next.add({ [unit]: interval });
    date = next.toString();
  }

  return dates;
}

function toCalendarDates(
  { rule, ifMissed }: DueDatesRepeat,
  { dueDate, today, lastDate, firstDayOfWeek }: OccurrenceDatesInput
): string[] {
  if (lastDate <= dueDate) {
    return [];
  }

  const isStayingOverdue = ifMissed === 'stayOverdue' && today > dueDate;
  const lastCompleted = isStayingOverdue ? today : dueDate;
  const skipsWeekends = rule.frequency === 'daily' && rule.skipWeekends;
  const calendar = toRuleCalendar(rule, dueDate, firstDayOfWeek);
  const first = toRuleMoment(dueDate);
  const last = toRuleMoment(lastDate);
  return calendar
    .between(first, last, true)
    .map(moment => moment.toPlainDate().toString())
    .filter(date => date > lastCompleted && !(skipsWeekends && isWeekend(date)));
}
