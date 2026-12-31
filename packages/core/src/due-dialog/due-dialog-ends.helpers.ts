import type { z } from 'zod';

import { toNextDue } from '../task/next-due.helpers';
import {
  endCountSchema,
  type Repeat,
  type RepeatEnds,
  type RepeatEndsDraft,
  repeatEndsSchema,
  repeatSchema,
  type RuleRepeat,
} from '../task/repeat.domain';
import { isEndOnOrAfterDue, isRepeatComingDue } from '../task/repeat-coming-due.helpers';
import { toMonthDayText } from '../task/due-text.helpers';
import { toCountText } from '../task/task-estimate.helpers';
import { dueDateSchema } from '../task/task.domain';
import { endBeforeDueMessage } from '../task/task-request.domain';
import type { EndsIssueInput, LastTimeInput, ShownEndsInput } from './due-dialog.domain';

export const endlessDraft: RepeatEndsDraft = { choice: 'never', date: '', count: '' };

export function toEditedEnds({ ends, repeat }: ShownEndsInput): RepeatEndsDraft {
  return ends ?? toEndsDraft(repeat);
}

export function withDraftEnds(repeat: Repeat | null, ends: RepeatEndsDraft | null) {
  if (ends === null || repeat === null || repeat.type === 'specificDates') {
    return repeat;
  }

  return { ...repeat, ends: toEnds(ends, 0) };
}

export function toFirstEndDate(dueDate: string): string {
  const trimmed = dueDate.trim();
  return dueDateSchema.safeParse(trimmed).success ? trimmed : '';
}

export function isBeforeFirstEndDate(date: string, firstDate: string): boolean {
  return firstDate !== '' && date < firstDate;
}

export function toEndCalendarHint(dueDate: string, today: string): string {
  const firstDate = toFirstEndDate(dueDate);

  if (firstDate === '') {
    return '';
  }

  const dayText = toMonthDayText(firstDate, today);
  return `Choose a date on or after ${dayText}`;
}

export function readCountIssues(count: string, completedCount: number): string[] {
  const ends = toEnds({ choice: 'afterCount', date: '', count }, completedCount);
  const parsed = repeatEndsSchema.safeParse(ends);

  if (parsed.success) {
    return [];
  }

  return parsed.error.issues.map(({ message }) => message);
}

export function toEndsBoxText(
  { choice, date, count }: RepeatEndsDraft,
  today: string,
  completedCount: number
): string {
  if (choice === 'onDate') {
    return toEndDateBoxText(date, today);
  }

  if (choice === 'afterCount') {
    return toEndCountBoxText(count, completedCount);
  }

  return 'Endless';
}

export function readEndsIssues(input: EndsIssueInput): string[] {
  if (!isRuleInput(input)) {
    return [];
  }

  const parsed = repeatSchema.safeParse(input.repeat);

  if (!parsed.success) {
    return toEndsMessages(parsed.error.issues);
  }

  const due = { date: input.dueDate };
  return isEndOnOrAfterDue({ due, repeat: input.repeat }) ? [] : [endBeforeDueMessage];
}

export function isLastTime({ repeat, due, moment }: LastTimeInput): boolean {
  const input = { repeat, dueDate: due.date };

  if (!isRuleInput(input) || !repeatSchema.safeParse(repeat).success) {
    return false;
  }

  const schedule = { due, repeat: input.repeat };
  const isValid = isEndOnOrAfterDue(schedule) && isRepeatComingDue(schedule);
  return isValid && toNextDue(due, input.repeat, moment).type === 'ended';
}

function toEndDateBoxText(date: string, today: string): string {
  const endDate = toFirstEndDate(date);

  if (endDate === '') {
    return 'End by a date';
  }

  const dayText = toMonthDayText(endDate, today);
  return `On ${dayText}`;
}

function toEndCountBoxText(count: string, completedCount: number): string {
  const text = count.trim();
  const times = Number(text);

  if (!endCountSchema.safeParse(times).success || times <= completedCount) {
    return 'End by a repeat count';
  }

  const timesText = toCountText(times, 'time');
  return `After ${timesText}, ${times - completedCount} left`;
}

function isRuleInput(input: EndsIssueInput): input is EndsIssueInput & { repeat: RuleRepeat } {
  const { repeat, dueDate } = input;
  const isDueDate = dueDateSchema.safeParse(dueDate).success;
  return repeat !== null && repeat.type !== 'specificDates' && isDueDate;
}

function toEndsMessages(issues: z.core.$ZodIssue[]): string[] {
  const endsIssues = issues.filter(({ path }) => path[0] === 'ends');
  return endsIssues.map(({ message }) => message);
}

function toEndsDraft(repeat: Repeat | null): RepeatEndsDraft {
  if (repeat === null || repeat.type === 'specificDates') {
    return endlessDraft;
  }

  const { ends } = repeat;

  if (ends.type === 'onDate') {
    return { ...endlessDraft, choice: 'onDate', date: ends.date };
  }

  if (ends.type === 'afterCount') {
    return { ...endlessDraft, choice: 'afterCount', count: String(ends.count) };
  }

  return endlessDraft;
}

function toEnds({ choice, date, count }: RepeatEndsDraft, completedCount: number): RepeatEnds {
  if (choice === 'onDate') {
    return { type: 'onDate', date: date.trim() };
  }

  if (choice === 'afterCount') {
    const text = count.trim();
    return { type: 'afterCount', count: text === '' ? Number.NaN : Number(text), completedCount };
  }

  return { type: 'never' };
}
