import { assertEvent, type DoneActorEvent } from 'xstate';

import { dueDateSchema } from '../task/task.domain';
import {
  type CustomRepeatDraft,
  type CustomRepeatInput,
  emptyCustomRepeat,
} from './custom-repeat.domain';
import { toCustomDraft } from './custom-repeat.helpers';
import type { DueDialogPieceInput, ShownPresetInput } from './due-dialog.domain';
import { toShownPreset } from './due-dialog.helpers';

export function toCustomInput({ context, event }: DueDialogPieceInput): CustomRepeatInput {
  assertEvent(event, 'customChosen');
  const draft = context.draft.trim();
  const dueDate = dueDateSchema.safeParse(draft).success ? draft : event.today;
  return { draft: context.custom ?? toStartDraft(context), dueDate };
}

export function toCustomDoneContents({ event }: { event: DoneActorEvent<CustomRepeatDraft> }) {
  return { preset: 'custom' as const, custom: event.output, endsError: null };
}

function toStartDraft(context: ShownPresetInput): CustomRepeatDraft {
  const isCustom = toShownPreset(context) === 'custom';
  return isCustom ? toCustomDraft(context.repeat) : emptyCustomRepeat;
}
