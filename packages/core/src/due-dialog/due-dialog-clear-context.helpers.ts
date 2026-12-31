import { assertEvent } from 'xstate';

import { type DueDialogPieceInput, noDateNote } from './due-dialog.domain';
import { toShownPreset } from './due-dialog.helpers';
import { endlessDraft } from './due-dialog-ends.helpers';

export function toDateClearedContents() {
  return {
    draft: '',
    error: null,
    timeDraft: '',
    timeZone: null,
    timeError: null,
    preset: 'none' as const,
    custom: null,
    ends: endlessDraft,
    endsError: null,
  };
}

export function isRepeatDateMissing({ context, event }: DueDialogPieceInput): boolean {
  assertEvent(event, 'setPressed');
  const { repeat } = event;
  const isDateEmpty = context.draft.trim() === '';
  return isDateEmpty && repeat !== null && toShownPreset({ ...context, repeat }) !== 'none';
}

export function toRepeatDateErrorContents() {
  return { error: noDateNote };
}

export function toRepeatDateErrorForgotten({ context, event }: DueDialogPieceInput) {
  assertEvent(event, 'presetChosen');
  const isRepeatRemoved = event.preset === 'none' && context.draft.trim() === '';
  return { error: isRepeatRemoved ? null : context.error };
}
