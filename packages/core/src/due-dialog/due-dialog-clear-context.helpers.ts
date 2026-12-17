import type { DueDialogPieceInput } from './due-dialog.domain';
import { toShownPreset } from './due-dialog.helpers';
import { endlessDraft } from './due-dialog-ends.helpers';

const noDateMessage = 'Enter a due date, or press the X to remove the date and its repeat.';

export function toDateClearedContents() {
  return {
    draft: '',
    error: null,
    timeDraft: '',
    timeError: null,
    preset: 'none' as const,
    custom: null,
    ends: endlessDraft,
    endsError: null,
  };
}

export function isRepeatDateMissing({ context }: DueDialogPieceInput): boolean {
  const isDateEmpty = context.draft.trim() === '';
  return isDateEmpty && context.repeat !== null && toShownPreset(context) !== 'none';
}

export function toRepeatDateErrorContents() {
  return { error: noDateMessage };
}

export function toRepeatDateErrorForgotten({ context }: DueDialogPieceInput) {
  return { error: context.error === noDateMessage ? null : context.error };
}
