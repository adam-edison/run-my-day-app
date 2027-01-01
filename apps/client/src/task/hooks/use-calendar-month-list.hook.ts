import { toCalendarMonths, toCalendarYears, toMonthChange } from '@run-my-day/core/task';
import { useState } from 'react';

import type { CalendarMonthListInput } from '../due.domain';

export function useCalendarMonthList({ month, onShiftMonth, onClose }: CalendarMonthListInput) {
  const [year, setYear] = useState<string | null>(null);
  const [isShown, setIsShown] = useState(false);
  const isChoosingYear = year === null;

  return {
    title: isChoosingYear ? 'Choose a year' : `Choose a month in ${year}`,
    choices: isChoosingYear ? toCalendarYears(month) : toCalendarMonths(month, year),
    isShown,
    show(): void {
      setIsShown(true);
    },
    choose(value: string): void {
      if (isChoosingYear) {
        setYear(value);
        return;
      }

      const change = toMonthChange(month, value);
      setYear(null);
      setIsShown(false);
      onClose();
      onShiftMonth(change);
    },
    close(): void {
      setYear(null);
      setIsShown(false);
      onClose();
    },
  };
}
