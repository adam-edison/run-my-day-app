import { assertEvent, assign, not, setup } from 'xstate';

import { toCalendarMonth } from '../task/due-picker.helpers';
import {
  type DueDialogEffects,
  type DueDialogMachineTypes,
  type DueDialogPieceInput,
  initialDueDialogContents,
} from './due-dialog.domain';
import {
  isDraftInvalid,
  toDialogDue,
  toDialogRepeat,
  toDraftErrorContents,
  toDraftMonth,
} from './due-dialog.helpers';
import {
  isEndCountChosen,
  isEndCountInvalid,
  isEndDateChosen,
  isEndsInvalid,
  toCountErrorContents,
  toEndCalendarContents,
  toEndCountContents,
  toEndDateContents,
  toEndsChoiceContents,
  toEndsErrorContents,
  toEndThisMonthContents,
  toRestoredEndsContents,
  toShiftedEndMonthContents,
} from './due-dialog-ends-context.helpers';
import {
  toDraftContents,
  toPresetContents,
  toShiftedMonthContents,
  toShortcutContents,
  toThisMonthContents,
} from './due-dialog-date-context.helpers';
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
      isEndDateChosen: isEndDateChosen,
      isEndCountChosen: isEndCountChosen,
      isEndCountInvalid: isEndCountInvalid,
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
      recordCountError: assign(toCountErrorContents),
      restoreEnds: assign(toRestoredEndsContents),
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
              endsChosen: [
                {
                  guard: 'isEndDateChosen',
                  target: 'endCalendar',
                  actions: ['recordEndsChoice', 'openEndCalendar'],
                },
                { guard: 'isEndCountChosen', target: 'endCount', actions: 'recordEndsChoice' },
                { actions: 'recordEndsChoice' },
              ],
              clockOpened: { target: 'clock', actions: 'openClock' },
            },
          },
          endCalendar: {
            on: {
              endMonthShifted: { actions: 'shiftEndMonth' },
              endThisMonthPressed: { actions: 'showEndThisMonth' },
              endDatePressed: { target: 'date', actions: 'recordEndDate' },
              endCalendarClosed: { target: 'date', actions: 'restoreEnds' },
            },
          },
          endCount: {
            on: {
              endCountChanged: { actions: 'recordEndCount' },
              endCountSet: [
                { guard: 'isEndCountInvalid', actions: 'recordCountError' },
                { target: 'date' },
              ],
              endCountClosed: { target: 'date', actions: 'restoreEnds' },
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

function toOpenContents({ event }: DueDialogPieceInput) {
  assertEvent(event, ['fieldFocused', 'opened']);
  const { date, time } = event.due;
  const todayMonth = toCalendarMonth(event.today);
  return {
    ...initialDueDialogContents,
    isTyping: event.isTyping,
    openedDate: date,
    draft: date,
    timeDraft: time,
    clockStartTime: time,
    month: toDraftMonth(date, todayMonth),
    repeat: event.repeat,
  };
}
