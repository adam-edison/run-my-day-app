import { assertEvent, assign, setup } from 'xstate';

import {
  type DueDialogEffects,
  type DueDialogMachineTypes,
  type DueDialogPieceInput,
  initialDueDialogContents,
} from './due-dialog.domain';
import { readDraftIssues, toDialogDue } from './due-dialog.helpers';

export function createDueDialogMachine(effects: DueDialogEffects) {
  return setup({
    types: {} as DueDialogMachineTypes,
    guards: {
      isReturningFocus: isReturningFocus,
      isDraftInvalid: isDraftInvalid,
    },
    actions: {
      openDialog: assign(toOpenContents),
      forgetReturningFocus: assign({ returningFocusTo: null }),
      recordDraft: assign(toDraftContents),
      recordDraftError: assign(toDraftErrorContents),
      setDue: ({ context }) => {
        const dialogDue = toDialogDue(context);
        effects.setDue(dialogDue);
      },
      returnFocus: ({ context }) => effects.returnFocus(context.field),
      recordReturningFocus: assign(({ context }) => ({ returningFocusTo: context.field })),
    },
  }).createMachine({
    context: initialDueDialogContents,
    initial: 'closed',
    states: {
      closed: {
        on: {
          fieldFocused: [
            { guard: 'isReturningFocus', actions: 'forgetReturningFocus' },
            { target: 'open', actions: 'openDialog' },
          ],
          opened: { target: 'open', actions: 'openDialog' },
        },
      },
      open: {
        on: {
          draftChanged: { actions: 'recordDraft' },
          setPressed: [
            { guard: 'isDraftInvalid', actions: 'recordDraftError' },
            { target: 'closed', actions: ['setDue', 'recordReturningFocus', 'returnFocus'] },
          ],
          dismissed: { target: 'closed', actions: ['recordReturningFocus', 'returnFocus'] },
        },
      },
    },
  });
}

function isReturningFocus({ context, event }: DueDialogPieceInput): boolean {
  assertEvent(event, 'fieldFocused');
  return context.returningFocusTo === event.field;
}

function isDraftInvalid({ context }: DueDialogPieceInput): boolean {
  return readDraftIssues(context).length > 0;
}

function toOpenContents({ event }: DueDialogPieceInput) {
  assertEvent(event, ['fieldFocused', 'opened']);
  return {
    field: event.field,
    due: event.due,
    draft: event.due[event.field],
    error: null,
    returningFocusTo: null,
  };
}

function toDraftContents({ event }: DueDialogPieceInput) {
  assertEvent(event, 'draftChanged');
  return { draft: event.draft, error: null };
}

function toDraftErrorContents({ context }: DueDialogPieceInput) {
  const [issue] = readDraftIssues(context);
  return { error: issue?.message ?? null };
}
