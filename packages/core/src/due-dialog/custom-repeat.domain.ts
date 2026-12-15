import type { ActorRefFrom } from 'xstate';
import { z } from 'zod';

import type { DayOfTheWeek } from '../day-and-time/day-and-time.domain';
import type { CompletionUnit } from '../task/repeat.domain';
import type { customRepeatMachine } from './custom-repeat.machine';

export const repeatTypeSchema = z.enum(['dueDates', 'completionDate', 'specificDates']);

export const monthlyOnChoiceSchema = z.enum(['day', 'position', 'lastPosition', 'lastDay']);

type RepeatType = z.infer<typeof repeatTypeSchema>;

export type MonthlyOnChoice = z.infer<typeof monthlyOnChoiceSchema>;

export interface CustomRepeatDraft {
  type: RepeatType;
  interval: string;
  unit: CompletionUnit;
  skipWeekends: boolean;
  days: DayOfTheWeek[];
  monthlyOn: MonthlyOnChoice;
  dates: string[];
}

export interface CustomRepeatInput {
  draft: CustomRepeatDraft;
  dueDate: string;
}

export interface MonthlyOnOption {
  value: MonthlyOnChoice;
  label: string;
}

interface CustomRepeatContext extends CustomRepeatInput {
  month: string;
  error: string | null;
}

type CustomRepeatEvent =
  | { type: 'typeChosen'; repeatType: RepeatType }
  | { type: 'intervalChanged'; interval: string }
  | { type: 'unitChosen'; unit: CompletionUnit }
  | { type: 'skipWeekendsToggled' }
  | { type: 'dayToggled'; day: DayOfTheWeek }
  | { type: 'monthlyOnChosen'; monthlyOn: MonthlyOnChoice }
  | { type: 'dateToggled'; date: string }
  | { type: 'monthShifted'; change: number }
  | { type: 'thisMonthPressed'; today: string }
  | { type: 'backPressed' };

export interface CustomRepeatMachineTypes {
  context: CustomRepeatContext;
  events: CustomRepeatEvent;
  input: CustomRepeatInput;
  output: CustomRepeatDraft;
}

export type CustomRepeatActor = ActorRefFrom<typeof customRepeatMachine>;

export interface CustomRepeatPieceInput {
  context: CustomRepeatContext;
  event: CustomRepeatEvent;
}

export const emptyCustomRepeat: CustomRepeatDraft = {
  type: 'dueDates',
  interval: '1',
  unit: 'days',
  skipWeekends: false,
  days: [],
  monthlyOn: 'day',
  dates: [],
};
