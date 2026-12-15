import { assign, setup } from 'xstate';

import { toCalendarMonth } from '../task/due-picker.helpers';
import type { CustomRepeatInput, CustomRepeatMachineTypes } from './custom-repeat.domain';
import {
  isCustomInvalid,
  toCustomErrorContents,
  toDateContents,
  toDayContents,
  toIntervalContents,
  toMonthlyOnContents,
  toShiftedMonthContents,
  toSkipWeekendsContents,
  toThisMonthContents,
  toTypeContents,
  toUnitContents,
} from './custom-repeat-context.helpers';

export const customRepeatMachine = setup({
  types: {} as CustomRepeatMachineTypes,
  guards: { isCustomInvalid },
  actions: {
    recordType: assign(toTypeContents),
    recordInterval: assign(toIntervalContents),
    recordUnit: assign(toUnitContents),
    toggleSkipWeekends: assign(toSkipWeekendsContents),
    toggleDay: assign(toDayContents),
    recordMonthlyOn: assign(toMonthlyOnContents),
    toggleDate: assign(toDateContents),
    recordError: assign(toCustomErrorContents),
    shiftMonth: assign(toShiftedMonthContents),
    showThisMonth: assign(toThisMonthContents),
  },
}).createMachine({
  context: ({ input }) => toStartContents(input),
  initial: 'editing',
  states: {
    editing: {
      on: {
        typeChosen: { actions: 'recordType' },
        intervalChanged: { actions: 'recordInterval' },
        unitChosen: { actions: 'recordUnit' },
        skipWeekendsToggled: { actions: 'toggleSkipWeekends' },
        dayToggled: { actions: 'toggleDay' },
        monthlyOnChosen: { actions: 'recordMonthlyOn' },
        dateToggled: { actions: 'toggleDate' },
        monthShifted: { actions: 'shiftMonth' },
        thisMonthPressed: { actions: 'showThisMonth' },
        backPressed: [{ guard: 'isCustomInvalid', actions: 'recordError' }, { target: 'done' }],
      },
    },
    done: { type: 'final' },
  },
  output: ({ context }) => context.draft,
});

function toStartContents({ draft, dueDate }: CustomRepeatInput) {
  return { draft, dueDate, month: toCalendarMonth(dueDate), error: null };
}
