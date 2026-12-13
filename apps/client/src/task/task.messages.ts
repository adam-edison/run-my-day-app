import { monthNames, type TaskRejection } from '@run-my-day/core/task';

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

export const REPEAT_UNIT_CHOICES: Choice[] = [
  { value: 'weeks', label: 'Weeks' },
  { value: 'months', label: 'Months' },
  { value: 'years', label: 'Years' },
  { value: 'daysAfterCompletion', label: 'Days after completion' },
  { value: 'weeksAfterCompletion', label: 'Weeks after completion' },
  { value: 'monthsAfterCompletion', label: 'Months after completion' },
  { value: 'yearsAfterCompletion', label: 'Years after completion' },
];

export const REPEAT_UNIT_DESCRIPTION =
  'Weeks, months, and years keep the rhythm: Mondays stay Mondays, even after a late finish. ' +
  'After completion keeps the gap: 7 days after completion is always 7 days after you finish.';

export const MONTHLY_ON_CHOICES: Choice[] = [
  { value: 'day', label: 'A day of the month' },
  { value: 'lastDay', label: 'The last day of the month' },
  { value: 'position', label: 'A set position, such as the 2nd Tuesday' },
];

export const DAY_OF_MONTH_CHOICES: Choice[] = Array.from({ length: 31 }, (_, index) => {
  const day = String(index + 1);
  return { value: day, label: day };
});

export const DAY_OF_MONTH_HINT = 'A month without this day, such as the 31st in April, is skipped.';

export const YEARLY_DAY_HINT = 'A yearly repeat on February 29 skips the years without it.';

export const MONTH_CHOICES: Choice[] = monthNames.map((label, index) => ({
  value: String(index + 1),
  label,
}));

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
];

export const WEEKDAY_HINT =
  'Weekday means any day from Monday to Friday. ' +
  'The last weekday is the last day from Monday to Friday in the month.';
