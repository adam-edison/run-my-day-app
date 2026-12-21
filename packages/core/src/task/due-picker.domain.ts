import type { DayOfTheWeek } from '../day-and-time/day-and-time.domain';

export type DateShortcut = 'today' | 'tomorrow' | 'nextWeek' | 'nextMonth';

export interface WeekdayHeader {
  day: DayOfTheWeek;
  letter: string;
}
