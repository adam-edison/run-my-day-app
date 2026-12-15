import { assertEvent, assign, not, setup } from 'xstate';

import { toCalendarMonth, toShiftedMonth, toShortcutDate } from '../task/due-picker.helpers';
import {
  type DueDialogEffects,
  type DueDialogMachineTypes,
  type DueDialogPieceInput,
  initialDueDialogContents,
} from './due-dialog.domain';
import { readDraftIssues, toDialogDue, toDialogRepeat, toDraftMonth } from './due-dialog.helpers';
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
import {
  isTimeDraftClockTime,
  toClockOpenContents,
  toHourContents,
  toMinuteContents,
  toRestoredTimeContents,
  toTimeContents,
} from './due-dialog-time-context.helpers';

export function createDueDialogMachine(effects: DueDialogEffects) {
  return setup({
    types: {} as DueDialogMachineTypes,
    guards: {
      isReturningFocus: isReturningFocus,
      isDraftInvalid: isDraftInvalid,
      isEndsInvalid: isEndsInvalid,
      isTimeDraftClockTime: isTimeDraftClockTime,
    },
    actions: {
      openDialog: assign(toOpenContents),
      forgetReturningFocus: assign({ isReturningFocus: false }),
      startTyping: assign({ isTyping: true }),
      recordDraft: assign(toDraftContents),
      recordTime: assign(toTimeContents),
      openClock: assign(toClockOpenContents),
      restoreTime: assign(toRestoredTimeContents),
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
        const dialogDue = toDialogDue(piece.context);
        const { repeat } = toDialogRepeat(piece, dialogDue);
        effects.setDue(dialogDue, repeat);
      },
      returnFocus: () => effects.returnFocus(),
      recordReturningFocus: assign({ isReturningFocus: true }),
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
        initial: 'date',
        states: {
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
              clockOpened: { target: 'clock', actions: 'openClock' },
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
          clock: {
            initial: 'hour',
            states: {
              hour: {
                on: {
                  hourChosen: { target: 'minute', actions: 'recordHour' },
                  minuteModeChosen: { guard: 'isTimeDraftClockTime', target: 'minute' },
                },
              },
              minute: {
                always: { guard: not('isTimeDraftClockTime'), target: 'hour' },
                on: {
                  hourModeChosen: { target: 'hour' },
                  minuteChosen: { actions: 'recordMinute' },
                },
              },
            },
            on: {
              clockSet: { target: 'date' },
              clockClosed: { target: 'date', actions: 'restoreTime' },
            },
          },
        },
        on: {
          typingStarted: { actions: 'startTyping' },
          draftChanged: { actions: 'recordDraft' },
          timeChanged: { actions: 'recordTime' },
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
  return context.isReturningFocus;
}

function isDraftInvalid({ context }: DueDialogPieceInput): boolean {
  return readDraftIssues(context).length > 0;
}

function toOpenContents({ event }: DueDialogPieceInput) {
  assertEvent(event, ['fieldFocused', 'opened']);
  const { date, time } = event.due;
  const todayMonth = toCalendarMonth(event.today);
  return {
    isTyping: event.isTyping,
    openedDate: date,
    draft: date,
    error: null,
    timeDraft: time,
    timeError: null,
    clockStartTime: time,
    clockStartError: null,
    isReturningFocus: false,
    month: toDraftMonth(date, todayMonth),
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

function toDraftErrorContents({ context }: DueDialogPieceInput) {
  const issues = readDraftIssues(context);
  const dateIssue = issues.find(({ path }) => path[0] === 'date');
  const timeIssue = issues.find(({ path }) => path[0] === 'time');
  return { error: dateIssue?.message ?? null, timeError: timeIssue?.message ?? null };
}
