import { Temporal } from 'temporal-polyfill';

import { toTimeZoneAt, toUserDate } from '../day-and-time/user-date.helpers';
import type { DueStatus, DueStatusInput } from './task.domain';

export function toDueStatus(input: DueStatusInput): DueStatus {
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

export function toDueDay(input: DueStatusInput): string {
  const { due, history } = input;

  if (due.time === null) {
    return due.date;
  }

  const dueMoment = toDueMoment(input, due.time);
  const dueMomentText = dueMoment.toString();
  return toUserDate(history, dueMomentText);
}

function toDateStatus(dueDate: string, today: string): DueStatus {
  const order = Temporal.PlainDate.compare(dueDate, today);

  if (order < 0) {
    return 'overdue';
  }

  return order === 0 ? 'dueToday' : 'dueLater';
}

function toDueMoment({ due, history, now }: DueStatusInput, time: string): Temporal.Instant {
  const timeZone = toTimeZoneAt(history, now);
  const date = Temporal.PlainDate.from(due.date);
  const plainTime = Temporal.PlainTime.from(time);
  const moment = date.toZonedDateTime({ timeZone, plainTime });
  return moment.toInstant();
}
