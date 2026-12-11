import { Temporal } from 'temporal-polyfill';

import { toTimeZoneAt, toUserDate } from '../day-and-time/user-date.helpers';
import type { DueStatus, DueStatusInput } from './task.domain';

export function toDueStatus({ due, history, now }: DueStatusInput): DueStatus {
  const today = toUserDate(history, now);

  if (due.time === null) {
    return toDateStatus(due.date, today);
  }

  const timeZone = toTimeZoneAt(history, now);
  const dueMoment = toDueMoment(due.date, due.time, timeZone);
  const nowMoment = Temporal.Instant.from(now);

  if (Temporal.Instant.compare(nowMoment, dueMoment) >= 0) {
    return 'overdue';
  }

  const dueMomentText = dueMoment.toString();
  const dueDay = toUserDate(history, dueMomentText);
  return dueDay === today ? 'dueToday' : 'dueLater';
}

function toDateStatus(dueDate: string, today: string): DueStatus {
  const order = Temporal.PlainDate.compare(dueDate, today);

  if (order < 0) {
    return 'overdue';
  }

  return order === 0 ? 'dueToday' : 'dueLater';
}

function toDueMoment(dueDate: string, time: string, timeZone: string): Temporal.Instant {
  const date = Temporal.PlainDate.from(dueDate);
  const plainTime = Temporal.PlainTime.from(time);
  const moment = date.toZonedDateTime({ timeZone, plainTime });
  return moment.toInstant();
}
