import type { DayOfTheWeek } from '@run-my-day/core/day-and-time';
import type { RepeatDraft } from '@run-my-day/core/task';

export interface RepeatFieldsProps {
  repeat: RepeatDraft;
  dueDate: string;
  repeatError: string | null;
  canEdit: boolean;
  onChangeRepeat: (repeat: RepeatDraft) => void;
}

export type RepeatCustomFieldsProps = Omit<RepeatFieldsProps, 'dueDate'>;

export type RepeatDateFieldsProps = Omit<RepeatCustomFieldsProps, 'repeatError'>;

export interface RepeatDaysProps {
  days: DayOfTheWeek[];
  canEdit: boolean;
  onChangeDays: (days: DayOfTheWeek[]) => void;
}
