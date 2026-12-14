import { assertEvent } from 'xstate';

import { type DueDraft, dueDraftSchema } from '../task/task.domain';
import type { DialogDueInput, DueDialogPieceInput, DueField } from './due-dialog.domain';

export function toDialogDueInput({ context, event }: DueDialogPieceInput): DialogDueInput {
  assertEvent(event, 'setPressed');
  return { due: event.due, field: context.field, draft: context.draft };
}

export function toDialogDue({ due, field, draft }: DialogDueInput): DueDraft {
  return draft.trim() === '' ? toClearedDue(due, field) : { ...due, [field]: draft };
}

export function toClearedDue(due: DueDraft, field: DueField): DueDraft {
  return field === 'date' ? { date: '', time: '' } : { ...due, time: '' };
}

export function readDraftIssues(input: DialogDueInput) {
  const dialogDue = toDialogDue(input);
  const issues = dueDraftSchema.safeParse(dialogDue).error?.issues ?? [];
  return issues.filter(({ path }) => path[0] === input.field);
}
