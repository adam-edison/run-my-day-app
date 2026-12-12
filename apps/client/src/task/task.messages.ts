import type { TaskRejection } from '@run-my-day/core/task';

import { DAY_LABELS } from '../day-and-time/day-and-time.messages';
import type { Choice } from '../form/form.domain';
const TASK_SAVE_ERRORS: Record<TaskRejection, string> = {
  invalidTitle: 'The server rejected this title. Edit it and try again.',
  unauthorized: 'Your session has expired. Sign out and sign in again to add this task.',
  forbidden: 'You do not have permission to add tasks.',
};

export function toTaskSaveError(rejection: TaskRejection | null): string | null {
  return rejection === null ? null : TASK_SAVE_ERRORS[rejection];
}

const UNCONFIRMED_TASK = 'The server did not confirm the task.';

export const TASKS_REFRESH_UNCONFIRMED_MESSAGE = `${UNCONFIRMED_TASK} Refresh to check whether it was added.`;

export const CAPTURE_UNCONFIRMED_MESSAGE = `${UNCONFIRMED_TASK} Open Tasks to check whether it was added.`;
export const REPEAT_PRESET_CHOICES: Choice[] = [
  { value: 'none', label: 'Does not repeat' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekdays', label: 'Every weekday' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
  { value: 'custom', label: 'Custom' },
];

export const REPEAT_FREQUENCY_CHOICES: Choice[] = [
  { value: 'daily', label: 'Days' },
  { value: 'weekly', label: 'Weeks' },
  { value: 'monthly', label: 'Months' },
  { value: 'yearly', label: 'Years' },
];

export const MONTHLY_ON_CHOICES: Choice[] = [
  { value: 'dueDay', label: 'The same day of the month' },
  { value: 'position', label: 'A set position, such as the 2nd Tuesday' },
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
  { value: 'day', label: 'Day of the month' },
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
