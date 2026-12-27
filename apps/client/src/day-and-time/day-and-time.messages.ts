import {
  type DayAndTimeRejection,
  type DayOfTheWeek,
  daysOfTheWeek,
} from '@run-my-day/core/day-and-time';

import type { Choice } from '../form/form.domain';

export const dayLabels: Record<DayOfTheWeek, string> = {
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
  sunday: 'Sunday',
};

export const firstDayChoices: Choice[] = daysOfTheWeek.map(day => ({
  value: day,
  label: dayLabels[day],
}));

const errorMessages: Record<DayAndTimeRejection | 'saveUnconfirmed', string> = {
  invalidSettings: 'The server does not accept this time zone. Choose another time zone.',
  unauthorized: 'Your session expired, so your settings were not saved. Choose them again.',
  forbidden: 'You do not have permission to change these settings.',
  saveUnconfirmed: 'The server did not confirm your change. Choose it again to keep it.',
};

export function toErrorMessage(
  rejection: DayAndTimeRejection | null,
  saveUnconfirmed: boolean
): string | null {
  if (rejection !== null) {
    return errorMessages[rejection];
  }

  return saveUnconfirmed ? errorMessages.saveUnconfirmed : null;
}
