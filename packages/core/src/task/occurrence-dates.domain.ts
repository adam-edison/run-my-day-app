import type { DayOfTheWeek } from '../day-and-time/day-and-time.domain';
import type { Repeat } from './repeat.domain';

export interface OccurrenceDatesInput {
  dueDate: string;
  repeat: Repeat | null;
  today: string;
  lastDate: string;
  firstDayOfWeek: DayOfTheWeek;
  toDay: (date: string) => string;
}

export type DueDatesRepeat = Extract<Repeat, { type: 'dueDates' }>;

export type CompletionRepeat = Extract<Repeat, { type: 'completionDate' }>;
