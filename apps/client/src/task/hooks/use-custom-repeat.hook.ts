import type { DayOfTheWeek } from '@run-my-day/core/day-and-time';
import {
  type CustomRepeatActor,
  type DueCalendarSettings,
  monthlyOnChoiceSchema,
  repeatTypeSchema,
  toCustomSummaryText,
  toFirstSpecificDate,
  toMonthlyOnOptions,
} from '@run-my-day/core/due-dialog';
import { completionUnitSchema, toWeekdayHeaders } from '@run-my-day/core/task';
import { useSelector } from '@xstate/react';

import type { CustomRepeatControls } from '../repeat.domain';

export function useCustomRepeat(
  page: CustomRepeatActor | undefined,
  { today, firstDayOfWeek }: DueCalendarSettings,
  onBack: () => void
): CustomRepeatControls | null {
  const snapshot = useSelector(page, current => current);

  if (page === undefined || snapshot === undefined || snapshot.status !== 'active') {
    return null;
  }

  const { draft, dueDate, month, error } = snapshot.context;
  return {
    draft,
    error,
    summary: toCustomSummaryText(draft, dueDate),
    days: toWeekdayHeaders(firstDayOfWeek).map(({ day }) => day),
    monthlyOnChoices: toMonthlyOnOptions(dueDate),
    calendar: {
      today,
      month,
      firstDate: toFirstSpecificDate(dueDate),
      firstDayOfWeek,
      onShiftMonth: (change: number) => page.send({ type: 'monthShifted', change }),
      onShowThisMonth: () => page.send({ type: 'thisMonthPressed', today }),
      onPressDate: (date: string) => page.send({ type: 'dateToggled', date }),
    },
    onChooseType: (type: string) =>
      page.send({ type: 'typeChosen', repeatType: repeatTypeSchema.parse(type) }),
    onChangeInterval: (interval: string) => page.send({ type: 'intervalChanged', interval }),
    onChooseUnit: (unit: string) =>
      page.send({ type: 'unitChosen', unit: completionUnitSchema.parse(unit) }),
    onToggleSkipWeekends: () => page.send({ type: 'skipWeekendsToggled' }),
    onToggleDay: (day: DayOfTheWeek) => page.send({ type: 'dayToggled', day }),
    onChooseMonthlyOn: (monthlyOn: string) =>
      page.send({ type: 'monthlyOnChosen', monthlyOn: monthlyOnChoiceSchema.parse(monthlyOn) }),
    onSet: () => page.send({ type: 'repeatSet' }),
    onBack,
  };
}
