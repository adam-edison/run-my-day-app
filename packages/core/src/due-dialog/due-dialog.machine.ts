import { assertEvent, assign, fromCallback, setup } from 'xstate';

import type { DayAndTimeHistoryApiInterface } from '../day-and-time/day-and-time.domain';
import { toCalendarMonth, toShiftedMonth, toShortcutDate } from '../task/due-picker.helpers';
import {
  type DueDialogEffects,
  type DueDialogEvent,
  type DueDialogMachineTypes,
  type DueDialogPieceInput,
  initialDueDialogContents,
} from './due-dialog.domain';
import { readDraftIssues, toDialogDue, toDialogDueInput, toDraftMonth } from './due-dialog.helpers';

export function createDueDialogMachine(
  effects: DueDialogEffects,
  dayAndTimeApi: DayAndTimeHistoryApiInterface
) {
  return setup({
    types: {} as DueDialogMachineTypes,
    actors: {
      loadDayAndTime: createDayAndTimeLoadRequest(dayAndTimeApi),
    },
    guards: {
      isReturningFocus: isReturningFocus,
      isDraftInvalid: isDraftInvalid,
    },
    actions: {
      recordDayAndTime: assign(toDayAndTimeContents),
      openDialog: assign(toOpenContents),
      forgetReturningFocus: assign({ returningFocusTo: null }),
      recordDraft: assign(toDraftContents),
      recordShortcutDate: assign(toShortcutContents),
      shiftMonth: assign(toShiftedMonthContents),
      showThisMonth: assign(toThisMonthContents),
      recordDraftError: assign(toDraftErrorContents),
      setDue: piece => {
        const input = toDialogDueInput(piece);
        const dialogDue = toDialogDue(input);
        effects.setDue(dialogDue);
      },
      returnFocus: ({ context }) => effects.returnFocus(context.field),
      recordReturningFocus: assign(({ context }) => ({ returningFocusTo: context.field })),
    },
  }).createMachine({
    context: initialDueDialogContents,
    invoke: { src: 'loadDayAndTime' },
    on: { dayAndTimeLoaded: { actions: 'recordDayAndTime' } },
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
          shortcutChosen: { actions: 'recordShortcutDate' },
          monthShifted: { actions: 'shiftMonth' },
          thisMonthPressed: { actions: 'showThisMonth' },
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

function isDraftInvalid(piece: DueDialogPieceInput): boolean {
  const input = toDialogDueInput(piece);
  return readDraftIssues(input).length > 0;
}

function toDayAndTimeContents({ event }: DueDialogPieceInput) {
  assertEvent(event, 'dayAndTimeLoaded');
  return { dayAndTimeHistory: event.dayAndTimeHistory };
}

function toOpenContents({ event }: DueDialogPieceInput) {
  assertEvent(event, ['fieldFocused', 'opened']);
  const draft = event.due[event.field];
  const todayMonth = toCalendarMonth(event.today);
  return {
    field: event.field,
    draft,
    error: null,
    returningFocusTo: null,
    month: toDraftMonth(draft, todayMonth),
  };
}

function toDraftContents({ context, event }: DueDialogPieceInput) {
  assertEvent(event, 'draftChanged');
  return { draft: event.draft, error: null, month: toDraftMonth(event.draft, context.month) };
}

function toShortcutContents({ event }: DueDialogPieceInput) {
  assertEvent(event, 'shortcutChosen');
  const draft = toShortcutDate(event.shortcut, event.today);
  return { draft, error: null, month: toCalendarMonth(draft) };
}

function toShiftedMonthContents({ context, event }: DueDialogPieceInput) {
  assertEvent(event, 'monthShifted');
  return { month: toShiftedMonth(context.month, event.change) };
}

function toThisMonthContents({ event }: DueDialogPieceInput) {
  assertEvent(event, 'thisMonthPressed');
  return { month: toCalendarMonth(event.today) };
}

function toDraftErrorContents(piece: DueDialogPieceInput) {
  const input = toDialogDueInput(piece);
  const [issue] = readDraftIssues(input);
  return { error: issue?.message ?? null };
}

function createDayAndTimeLoadRequest(dayAndTimeApi: DayAndTimeHistoryApiInterface) {
  return fromCallback<DueDialogEvent>(({ sendBack }) => {
    const controller = new AbortController();
    const listing = dayAndTimeApi.listDayAndTimeHistory(controller.signal);
    void listing.then(
      dayAndTimeHistory => sendBack({ type: 'dayAndTimeLoaded', dayAndTimeHistory }),
      () => undefined
    );

    return () => controller.abort();
  });
}
