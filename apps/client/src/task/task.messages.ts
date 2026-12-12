import type { TaskPriority, TaskStatus } from '@run-my-day/core/task';

import { DAY_LABELS } from '../day-and-time/day-and-time.messages';
import type { Choice } from '../form/form.domain';

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  inbox: 'Inbox',
  backlog: 'Backlog',
  ready: 'Ready',
  started: 'Started',
  done: 'Done',
  canceled: 'Canceled',
};

export const REPEAT_PRESET_CHOICES: Choice[] = [
  { value: 'none', label: 'Does not repeat' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekdays', label: 'Every weekday' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
  { value: 'custom', label: 'Custom' },
  { value: 'dates', label: 'On set dates' },
];

export const REPEAT_FREQUENCY_CHOICES: Choice[] = [
  { value: 'daily', label: 'Days' },
  { value: 'weekly', label: 'Weeks' },
  { value: 'monthly', label: 'Months' },
  { value: 'yearly', label: 'Years' },
];

export const MONTHLY_ON_CHOICES: Choice[] = [
  { value: 'dueDay', label: 'The same day of the month' },
  { value: 'position', label: 'A set week and day' },
];

export const MONTHLY_POSITION_CHOICES: Choice[] = [
  { value: '1', label: 'First' },
  { value: '2', label: 'Second' },
  { value: '3', label: 'Third' },
  { value: '4', label: 'Fourth' },
  { value: '-1', label: 'Last' },
];

export const MONTHLY_DAY_CHOICES: Choice[] = [
  ...Object.entries(DAY_LABELS).map(([value, label]) => ({ value, label })),
  { value: 'weekday', label: 'Weekday' },
  { value: 'day', label: 'Day' },
];

export const REPEAT_BASIS_CHOICES: Choice[] = [
  { value: 'dueDate', label: 'Due date' },
  { value: 'completionDate', label: 'Completion date' },
];

export const WEEKDAY_HINT =
  'Weekday means any day from Monday to Friday. ' +
  'The last weekday is the last business day of the month.';

export const REPEAT_BASIS_DESCRIPTION =
  'By due date keeps the rhythm: a late finish shortens the gap before the next one. ' +
  'By completion date keeps the gap: a late finish moves everything later.';

export const REPEAT_DATES_DESCRIPTION =
  'Enter each date as year-month-day, separated by commas. ' +
  'After the last date, the task no longer repeats.';

export const IF_MISSED_CHOICES: Choice[] = [
  { value: 'stayOverdue', label: 'Stay overdue' },
  { value: 'oweAll', label: 'Owe all' },
  { value: 'moveOn', label: 'Move on' },
];

export const IF_MISSED_DESCRIPTION =
  'When you finish late, stay overdue moves the due date to the next repeat date after today. ' +
  'Owe all moves it to the next repeat date after the old due date, ' +
  'so every missed date is owed. ' +
  'Move on never makes the task overdue: when your day ends without a completion, ' +
  'the due date moves to the next repeat date.';

export const REPEAT_ENDS_CHOICES: Choice[] = [
  { value: 'never', label: 'Never' },
  { value: 'onDate', label: 'On a date' },
  { value: 'afterRepeats', label: 'After a number of repeats' },
];

export const REPEAT_ENDS_DESCRIPTION =
  'After the end, completing the task leaves it Done. ' +
  'Repeats left counts down by one each time the due date moves.';

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  none: 'No priority',
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
};
