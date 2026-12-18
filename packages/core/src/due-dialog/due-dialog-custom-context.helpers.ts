import { assertEvent } from 'xstate';

import { dueDateSchema } from '../task/task.domain';
import type { CustomRepeatInput } from './custom-repeat.domain';
import { toCustomDraft, toPageDraft } from './custom-repeat.helpers';
import type { CustomDoneInput, DueDialogPieceInput } from './due-dialog.domain';
import { toDraftRepeat } from './due-dialog.helpers';
import { toRepeatStart } from './due-dialog-date-context.helpers';

export function toCustomInput({ context, event }: DueDialogPieceInput): CustomRepeatInput {
  assertEvent(event, 'customChosen');
  const dialogDate = context.draft.trim();
  const dueDate = dueDateSchema.safeParse(dialogDate).success ? dialogDate : context.today;
  const draft =
    context.custom ?? toCustomDraft(toDraftRepeat({ ...context, draft: dueDate }).repeat);
  return { draft: toPageDraft(draft, dueDate), dueDate };
}

export function toCustomDoneContents({ context, event }: CustomDoneInput) {
  return {
    preset: 'custom' as const,
    custom: event.output,
    endsError: null,
    ...toRepeatStart(context),
  };
}
