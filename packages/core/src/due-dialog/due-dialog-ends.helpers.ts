import type { z } from 'zod';

import { toNextOccurrence } from '../task/next-occurrence.helpers';
import {
  type Repeat,
  type RepeatEnds,
  type RepeatEndsDraft,
  repeatEndsSchema,
  repeatSchema,
} from '../task/repeat.domain';
import { isEndOnOrAfterDue, isRepeatComingDue } from '../task/repeat-coming-due.helpers';
import { toMonthDayText } from '../task/due-text.helpers';
import { dueDateSchema, endBeforeDueMessage } from '../task/task.domain';
import type { EndsIssueInput, RuleEndsIssueInput, ShownEndsInput } from './due-dialog.domain';

export const endlessDraft: RepeatEndsDraft = { choice: 'never', date: '', count: '' };

export function toEditedEnds({ ends, repeat }: ShownEndsInput): RepeatEndsDraft {
  return ends ?? toEndsDraft(repeat);
}

export function withDraftEnds(
  repeat: Repeat | null,
  ends: RepeatEndsDraft | null,
  completedCount: number
) {
  if (ends === null || repeat === null || repeat.type === 'specificDates') {
    return repeat;
  }

  return { ...repeat, ends: toEnds(ends, completedCount) };
}

export function toCompletedCount(repeat: Repeat | null): number {
  if (repeat === null || repeat.type === 'specificDates' || repeat.ends.type !== 'afterCount') {
    return 0;
  }

  return repeat.ends.completedCount;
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

export function toEndsBoxText({ choice, date, count }: RepeatEndsDraft, today: string): string {
  if (choice === 'onDate') {
    return toEndDateBoxText(date, today);
  }

  if (choice === 'afterCount') {
    return toEndCountBoxText(count);
  }

  return 'Never';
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

export function isLastTime(input: EndsIssueInput): boolean {
  if (!isRuleInput(input) || !repeatSchema.safeParse(input.repeat).success) {
    return false;
  }

  const { repeat, dueDate } = input;
  const due = { date: dueDate };
  const isValid = isEndOnOrAfterDue({ due, repeat }) && isRepeatComingDue({ due, repeat });
  return isValid && toNextOccurrence(input).type === 'ended';
}

function toEndDateBoxText(date: string, today: string): string {
  const endDate = toFirstEndDate(date);

  if (endDate === '') {
    return 'End by a date';
  }

  const dayText = toMonthDayText(endDate, today);
  return `Ends ${dayText}`;
}

function toEndCountBoxText(count: string): string {
  const issues = readCountIssues(count, 0);

  if (issues.length > 0) {
    return 'End by a repeat count';
  }

  const text = count.trim();
  const times = Number(text);
  return `Ends after ${times} ${times === 1 ? 'time' : 'times'}`;
}

function isRuleInput(input: EndsIssueInput): input is RuleEndsIssueInput {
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
