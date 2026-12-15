import type { z } from 'zod';

import { toNextOccurrence } from '../task/next-occurrence.helpers';
import {
  type Repeat,
  type RepeatEnds,
  type RepeatEndsDraft,
  repeatSchema,
} from '../task/repeat.domain';
import { isEndOnOrAfterDue, isRepeatComingDue } from '../task/repeat-coming-due.helpers';
import { dueDateSchema, endBeforeDueMessage, neverDueAgainMessage } from '../task/task.domain';
import type { EndsIssueInput, RuleEndsIssueInput, ShownEndsInput } from './due-dialog.domain';

const endlessDraft: RepeatEndsDraft = { choice: 'never', date: '', count: '' };

export function toEditedEnds({ ends, repeat }: ShownEndsInput): RepeatEndsDraft {
  return ends ?? toEndsDraft(repeat);
}

export function withDraftEnds(repeat: Repeat | null, ends: RepeatEndsDraft | null) {
  if (ends === null || repeat === null || repeat.type === 'specificDates') {
    return repeat;
  }

  return { ...repeat, ends: toEnds(ends) };
}

export function isEndsChanged(context: ShownEndsInput): boolean {
  const { ends, repeat } = context;
  const chosenDraft = toEditedEnds(context);
  const savedDraft = toEndsDraft(repeat);
  const chosenEnds = toEnds(chosenDraft);
  const savedEnds = toEnds(savedDraft);
  const isSame = JSON.stringify(chosenEnds) === JSON.stringify(savedEnds);
  return ends !== null && !isSame;
}

export function readEndsIssues(input: EndsIssueInput): string[] {
  const { repeat, dueDate } = input;
  const isDueDate = dueDateSchema.safeParse(dueDate).success;

  if (repeat === null || repeat.type === 'specificDates' || !isDueDate) {
    return [];
  }

  const parsed = repeatSchema.safeParse(repeat);
  return parsed.success
    ? readRuleEndsIssues({ ...input, repeat })
    : toEndsMessages(parsed.error.issues);
}

function readRuleEndsIssues(input: RuleEndsIssueInput): string[] {
  const { repeat, dueDate } = input;
  const due = { date: dueDate };

  if (!isEndOnOrAfterDue({ due, repeat })) {
    return [endBeforeDueMessage];
  }

  if (!input.isEndsChanged || !isRepeatComingDue({ due, repeat })) {
    return [];
  }

  const next = toNextOccurrence(input);
  return next.type === 'ended' ? [neverDueAgainMessage] : [];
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

function toEnds({ choice, date, count }: RepeatEndsDraft): RepeatEnds {
  if (choice === 'onDate') {
    return { type: 'onDate', date: date.trim() };
  }

  if (choice === 'afterCount') {
    const text = count.trim();
    return { type: 'afterCount', count: text === '' ? Number.NaN : Number(text) };
  }

  return { type: 'never' };
}
