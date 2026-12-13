import { monthNames, type TaskRejection } from '@run-my-day/core/task';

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
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'weekdays', label: 'Every weekday' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
  { value: 'custom', label: 'Custom' },
];

export const REPEAT_TYPE_CHOICES: Choice[] = [
  { value: 'dueDates', label: 'By due dates' },
  { value: 'completionDate', label: 'By completion date' },
  { value: 'specificDates', label: 'By specific dates' },
];

export const REPEAT_TYPE_DESCRIPTION = 'Due dates keep the rhythm. Completion date keeps the gap.';

export const REPEAT_UNIT_CHOICES: Choice[] = [
  { value: 'days', label: 'Day' },
  { value: 'weeks', label: 'Week' },
  { value: 'months', label: 'Month' },
  { value: 'years', label: 'Year' },
];

export const REPEAT_ENDS_CHOICES: Choice[] = [
  { value: 'never', label: 'Endless' },
  { value: 'onDate', label: 'End by a date' },
  { value: 'afterCount', label: 'End by a repeat count' },
];

export const SKIP_WEEKENDS_HINT = 'Saturday and Sunday dates are dropped, and counting goes on.';

export const MONTH_DAY_HINT = 'A month without this day, such as the 31st in April, is skipped.';

export const SPECIFIC_DATES_HINT = 'Press each date the task is due on.';

export function toMonthLabel(month: string): string {
  const [year, monthNumber] = month.split('-');
  return `${monthNames[Number(monthNumber) - 1] ?? ''} ${year ?? ''}`;
}

export function toDateLabel(date: string): string {
  const [year, month, day] = date.split('-');
  return `${monthNames[Number(month) - 1] ?? ''} ${Number(day)}, ${year ?? ''}`;
}
