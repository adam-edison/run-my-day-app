import { Temporal } from 'temporal-polyfill';

import { toTimeZoneAt, toUserDate } from '../day-and-time/user-date.helpers';
import type { DueStatus, DueStatusInput } from './task.domain';

export function toDueStatus(input: DueStatusInput): DueStatus {
  const status = toStrictDueStatus(input);
  return input.due.isOptional && status === 'overdue' ? 'dueToday' : status;
}

export function toDueMoment({ due, history, now }: DueStatusInput, time: string): Temporal.Instant {
  const timeZone = due.timeZone ?? toTimeZoneAt(history, now);
  const date = Temporal.PlainDate.from(due.date);
  const plainTime = Temporal.PlainTime.from(time);
  const moment = date.toZonedDateTime({ timeZone, plainTime });
  return moment.toInstant();
}

function toStrictDueStatus(input: DueStatusInput): DueStatus {
  const { due, history, now } = input;
  const today = toUserDate(history, now);

  if (due.time === null) {
    return toDateStatus(due.date, today);
  }

  const dueMoment = toDueMoment(input, due.time);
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
