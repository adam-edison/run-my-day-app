import { assertEvent, type DoneActorEvent } from 'xstate';

import { dueDateSchema } from '../task/task.domain';
import type { CustomRepeatDraft, CustomRepeatInput } from './custom-repeat.domain';
import { toCustomDraft, toPageDraft } from './custom-repeat.helpers';
import type { DueDialogPieceInput } from './due-dialog.domain';
import { toDraftRepeat } from './due-dialog.helpers';

export function toCustomInput({ context, event }: DueDialogPieceInput): CustomRepeatInput {
  assertEvent(event, 'customChosen');
  const dialogDate = context.draft.trim();
  const dueDate = dueDateSchema.safeParse(dialogDate).success ? dialogDate : event.today;
  const { repeat } = toDraftRepeat({ ...context, draft: dueDate });
  const draft = context.custom ?? toCustomDraft(repeat);
  return { draft: toPageDraft(draft, dueDate), dueDate };
}

export function toCustomDoneContents({ event }: { event: DoneActorEvent<CustomRepeatDraft> }) {
  return { preset: 'custom' as const, custom: event.output, endsError: null };
}
