import { assign, not, setup } from 'xstate';

import { customRepeatMachine } from './custom-repeat.machine';
import {
  type DueDialogEffects,
  type DueDialogMachineTypes,
  initialDueDialogContents,
} from './due-dialog.domain';
import {
  isRepeatDateMissing,
  toDateClearedContents,
  toRepeatDateErrorContents,
  toRepeatDateErrorForgotten,
} from './due-dialog-clear-context.helpers';
import { toCustomDoneContents, toCustomInput } from './due-dialog-custom-context.helpers';
import { isDraftInvalid, setDialogDue, toDraftErrorContents } from './due-dialog.helpers';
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
  toKeptCountContents,
  toReopenedCountContents,
  toRestoredEndsContents,
  toShiftedEndMonthContents,
} from './due-dialog-ends-context.helpers';
import {
  toDayStartContents,
  toDraftContents,
  toIfMissedContents,
  toOpenContents,
  toOptionalContents,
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
    actors: { customRepeat: customRepeatMachine },
    guards: {
      isDraftInvalid: isDraftInvalid,
      isRepeatDateMissing: isRepeatDateMissing,
      isEndsInvalid: isEndsInvalid,
      isEndDateChosen: isEndDateChosen,
      isEndCountChosen: isEndCountChosen,
      isEndCountInvalid: isEndCountInvalid,
      isTimeDraftClockTime: isTimeDraftClockTime,
    },
    actions: {
      openDialog: assign(toOpenContents),
      recordDayStart: assign(toDayStartContents),
      recordDraft: assign(toDraftContents),
      clearDate: assign(toDateClearedContents),
      recordRepeatDateError: assign(toRepeatDateErrorContents),
      forgetRepeatDateError: assign(toRepeatDateErrorForgotten),
      recordTime: assign(toTimeContents),
      recordOptional: assign(toOptionalContents),
      recordIfMissed: assign(toIfMissedContents),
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
      keepCount: assign(toKeptCountContents),
      reopenCount: assign(toReopenedCountContents),
      setDue: piece => setDialogDue(piece, effects),
      returnFocus: () => effects.returnFocus(),
    },
  }).createMachine({
    context: initialDueDialogContents,
    initial: 'closed',
    states: {
      closed: {
        on: { opened: { target: 'open', actions: 'openDialog' } },
      },
      open: {
        initial: 'date',
        states: {
          date: {
            on: {
              shortcutChosen: { actions: 'recordShortcutDate' },
              presetChosen: { actions: ['recordPreset', 'forgetRepeatDateError'] },
              customChosen: 'custom',
              monthShifted: { actions: 'shiftMonth' },
              thisMonthPressed: { actions: 'showThisMonth' },
              endsChosen: [
                {
                  guard: 'isEndDateChosen',
                  target: 'endCalendar',
                  actions: ['recordEndsChoice', 'openEndCalendar'],
                },
                {
                  guard: 'isEndCountChosen',
                  target: 'endCount',
                  actions: ['recordEndsChoice', 'reopenCount'],
                },
                { actions: 'recordEndsChoice' },
              ],
              clockOpened: { target: 'clock', actions: 'openClock' },
            },
          },
          custom: {
            invoke: {
              id: 'customRepeat',
              src: 'customRepeat',
              input: toCustomInput,
              onDone: { target: 'date', actions: assign(toCustomDoneContents) },
            },
            on: { customLeft: 'date' },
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
              endCountLeft: { target: 'date', actions: ['keepCount', 'restoreEnds'] },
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
          dayStarted: { actions: 'recordDayStart' },
          draftChanged: { actions: 'recordDraft' },
          dateCleared: { actions: 'clearDate' },
          timeChanged: { actions: 'recordTime' },
          optionalSwitched: { actions: 'recordOptional' },
          ifMissedChosen: { actions: 'recordIfMissed' },
          setPressed: [
            { guard: 'isDraftInvalid', actions: 'recordDraftError' },
            { guard: 'isRepeatDateMissing', actions: 'recordRepeatDateError' },
            { guard: 'isEndsInvalid', actions: 'recordEndsError' },
            { target: 'closed', actions: ['setDue', 'returnFocus'] },
          ],
          dismissed: { target: 'closed', actions: ['returnFocus'] },
        },
      },
    },
  });
}
