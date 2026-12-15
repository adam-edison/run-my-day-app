import { assertEvent, assign, not, setup } from 'xstate';

import { toCalendarMonth, toShiftedMonth, toShortcutDate } from '../task/due-picker.helpers';
import { isClockTime, toClockView, toPartsTime } from './due-clock.helpers';
import {
  type DueDialogEffects,
  type DueDialogMachineTypes,
  type DueDialogPieceInput,
  initialDueDialogContents,
} from './due-dialog.domain';
import {
  readDraftIssues,
  toDialogDue,
  toDialogDueInput,
  toDialogRepeat,
  toDraftMonth,
} from './due-dialog.helpers';
import {
  isEndsInvalid,
  toEndCalendarContents,
  toEndCountContents,
  toEndDateContents,
  toEndsChoiceContents,
  toEndsErrorContents,
  toEndThisMonthContents,
  toShiftedEndMonthContents,
} from './due-dialog-ends-context.helpers';

export function createDueDialogMachine(effects: DueDialogEffects) {
  return setup({
    types: {} as DueDialogMachineTypes,
    guards: {
      isReturningFocus: isReturningFocus,
      isDraftInvalid: isDraftInvalid,
      isEndsInvalid: isEndsInvalid,
      isDraftClockTime: isDraftClockTime,
      isTimeField: isTimeField,
    },
    actions: {
      openDialog: assign(toOpenContents),
      forgetReturningFocus: assign({ returningFocusTo: null }),
      recordDraft: assign(toDraftContents),
      recordShortcutDate: assign(toShortcutContents),
      recordPreset: assign(toPresetContents),
      shiftMonth: assign(toShiftedMonthContents),
      showThisMonth: assign(toThisMonthContents),
      recordHour: assign(toHourContents),
      recordMinute: assign(toMinuteContents),
      recordDraftError: assign(toDraftErrorContents),
      recordEndsChoice: assign(toEndsChoiceContents),
      recordEndDate: assign(toEndDateContents),
      recordEndCount: assign(toEndCountContents),
      openEndCalendar: assign(toEndCalendarContents),
      shiftEndMonth: assign(toShiftedEndMonthContents),
      showEndThisMonth: assign(toEndThisMonthContents),
      recordEndsError: assign(toEndsErrorContents),
      setDue: piece => {
        const input = toDialogDueInput(piece);
        const dialogDue = toDialogDue(input);
        const { repeat } = toDialogRepeat(piece, dialogDue);
        effects.setDue(dialogDue, repeat);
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
        initial: 'starting',
        states: {
          starting: {
            always: [{ guard: 'isTimeField', target: 'hour' }, { target: 'date' }],
          },
          date: {
            on: {
              shortcutChosen: { actions: 'recordShortcutDate' },
              presetChosen: { actions: 'recordPreset' },
              monthShifted: { actions: 'shiftMonth' },
              thisMonthPressed: { actions: 'showThisMonth' },
              endsChosen: { actions: 'recordEndsChoice' },
              endDateChanged: { actions: 'recordEndDate' },
              endCountChanged: { actions: 'recordEndCount' },
              endCalendarOpened: { target: 'endCalendar', actions: 'openEndCalendar' },
            },
          },
          endCalendar: {
            on: {
              endMonthShifted: { actions: 'shiftEndMonth' },
              endThisMonthPressed: { actions: 'showEndThisMonth' },
              endDatePressed: { target: 'date', actions: 'recordEndDate' },
              endCalendarClosed: { target: 'date' },
            },
          },
          hour: {
            on: {
              hourChosen: { target: 'minute', actions: 'recordHour' },
              minuteModeChosen: { guard: 'isDraftClockTime', target: 'minute' },
            },
          },
          minute: {
            always: { guard: not('isDraftClockTime'), target: 'hour' },
            on: {
              hourModeChosen: { target: 'hour' },
              minuteChosen: { actions: 'recordMinute' },
            },
          },
        },
        on: {
          draftChanged: { actions: 'recordDraft' },
          setPressed: [
            { guard: 'isDraftInvalid', actions: 'recordDraftError' },
            { guard: 'isEndsInvalid', actions: 'recordEndsError' },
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

function isDraftClockTime({ context }: DueDialogPieceInput): boolean {
  return isClockTime(context.draft);
}

function isTimeField({ context }: DueDialogPieceInput): boolean {
  return context.field === 'time';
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
    repeat: event.repeat,
    preset: null,
    ends: null,
    endsError: null,
    endMonth: '',
  };
}

function toPresetContents({ event }: DueDialogPieceInput) {
  assertEvent(event, 'presetChosen');
  return { preset: event.preset, endsError: null };
}

function toDraftContents({ context, event }: DueDialogPieceInput) {
  assertEvent(event, 'draftChanged');
  const month = toDraftMonth(event.draft, context.month);
  return { draft: event.draft, error: null, endsError: null, month };
}

function toShortcutContents({ event }: DueDialogPieceInput) {
  assertEvent(event, 'shortcutChosen');
  const draft = toShortcutDate(event.shortcut, event.today);
  return { draft, error: null, endsError: null, month: toCalendarMonth(draft) };
}

function toShiftedMonthContents({ context, event }: DueDialogPieceInput) {
  assertEvent(event, 'monthShifted');
  return { month: toShiftedMonth(context.month, event.change) };
}

function toThisMonthContents({ event }: DueDialogPieceInput) {
  assertEvent(event, 'thisMonthPressed');
  return { month: toCalendarMonth(event.today) };
}

function toHourContents({ event }: DueDialogPieceInput) {
  assertEvent(event, 'hourChosen');
  return { draft: toPartsTime({ hour: event.hour, minute: 0 }), error: null };
}

function toMinuteContents({ context, event }: DueDialogPieceInput) {
  assertEvent(event, 'minuteChosen');
  const { hour } = toClockView(context.draft);
  return { draft: toPartsTime({ hour, minute: event.minute }), error: null };
}

function toDraftErrorContents(piece: DueDialogPieceInput) {
  const input = toDialogDueInput(piece);
  const [issue] = readDraftIssues(input);
  return { error: issue?.message ?? null };
}
