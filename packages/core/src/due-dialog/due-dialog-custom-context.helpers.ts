import { assertEvent, type DoneActorEvent } from 'xstate';

import { dueDateSchema } from '../task/task.domain';
import {
  type CustomRepeatDraft,
  type CustomRepeatInput,
  emptyCustomRepeat,
} from './custom-repeat.domain';
import { toCustomDraft, toPageDraft } from './custom-repeat.helpers';
import type { DueDialogPieceInput, ShownPresetInput } from './due-dialog.domain';
import { toShownPreset } from './due-dialog.helpers';

export function toCustomInput({ context, event }: DueDialogPieceInput): CustomRepeatInput {
  assertEvent(event, 'customChosen');
  const dialogDate = context.draft.trim();
  const dueDate = dueDateSchema.safeParse(dialogDate).success ? dialogDate : event.today;
  const draft = context.custom ?? toStartDraft(context);
  return { draft: toPageDraft(draft, dueDate), dueDate };
}

export function toCustomDoneContents({ event }: { event: DoneActorEvent<CustomRepeatDraft> }) {
  return { preset: 'custom' as const, custom: event.output, endsError: null };
}

function toStartDraft(context: ShownPresetInput): CustomRepeatDraft {
  const isCustom = toShownPreset(context) === 'custom';
  return isCustom ? toCustomDraft(context.repeat) : emptyCustomRepeat;
}
