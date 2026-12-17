import { Temporal } from 'temporal-polyfill';

import {
  toCalendarDate,
  toDayAndTimeHistory,
  toTimeZoneAt,
} from '../day-and-time/user-date.helpers';
import type { Task, TaskStatus } from '../task/task.domain';
import {
  type ClearedReview,
  type InboxReview,
  type InboxReviewChange,
  type InboxReviewOutcome,
  laterTodayHours,
  type SnoozeChoice,
  type SnoozeMomentInput,
  snoozeMorningTime,
} from './inbox-review.domain';

export function reviewInboxTask(
  task: Pick<Task, 'status'>,
  review: InboxReview
): InboxReviewOutcome {
  if (task.status !== 'inbox') {
    return { type: 'notInInbox' };
  }

  return { type: 'reviewed', change: toReviewChange(review) };
}

export function toClearedReview(status: TaskStatus): ClearedReview {
  return {
    snoozedUntil: status === 'inbox' ? undefined : null,
    duplicateOfTaskId: status === 'canceled' ? undefined : null,
  };
}

export function isInInbox(task: Pick<Task, 'status' | 'snoozedUntil'>, now: string): boolean {
  if (task.status !== 'inbox') {
    return false;
  }

  const { snoozedUntil } = task;
  return snoozedUntil === undefined || Temporal.Instant.compare(snoozedUntil, now) <= 0;
}

export function toInboxTasks<InboxTask extends Task>(tasks: InboxTask[], now: string): InboxTask[] {
  return tasks.filter(task => isInInbox(task, now));
}

export function toDuplicateChoices<ChoiceTask extends Task>(
  tasks: ChoiceTask[],
  reviewedId: string,
  find: string
): ChoiceTask[] {
  const text = find.trim().toLocaleLowerCase();
  return tasks.filter(
    task =>
      task.id !== reviewedId &&
      task.status !== 'done' &&
      task.status !== 'canceled' &&
      task.title.toLocaleLowerCase().includes(text)
  );
}

export function toSnoozeChoices(moment: SnoozeMomentInput): SnoozeChoice[] {
  const { now } = moment;
  const history = toMomentHistory(moment);
  const timeZone = toTimeZoneAt(history, now);
  const zonedNow = Temporal.Instant.from(now).toZonedDateTimeISO(timeZone);
  const today = toCalendarDate(history, now);
  const laterToday = toLaterToday(zonedNow);
  const tomorrow = toMorning(today, 1, timeZone);
  const nextWeek = toMorning(today, 7, timeZone);
  const isLaterTodayShown = laterToday.toPlainDate().toString() === today;
  const choices: SnoozeChoice[] = [toChoice('tomorrow', tomorrow), toChoice('nextWeek', nextWeek)];
  return isLaterTodayShown ? [toChoice('laterToday', laterToday), ...choices] : choices;
}

export function toSnoozeUntil(
  { date, time }: { date: string; time: string | null },
  moment: SnoozeMomentInput
): string {
  const history = toMomentHistory(moment);
  const timeZone = toTimeZoneAt(history, moment.now);
  const plainTime = Temporal.PlainTime.from(time ?? snoozeMorningTime);
  const plainDate = Temporal.PlainDate.from(date);
  const zoned = plainDate.toZonedDateTime({ timeZone, plainTime });
  return zoned.toInstant().toString();
}

export function isSnoozeTimeAhead(until: string, now: string): boolean {
  return Temporal.Instant.compare(until, now) > 0;
}

function toMomentHistory({ dayAndTimeHistory, deviceTimeZone }: SnoozeMomentInput) {
  return toDayAndTimeHistory(dayAndTimeHistory, deviceTimeZone);
}

function toReviewChange(review: InboxReview): InboxReviewChange {
  const unsnoozed = { snoozedUntil: null, duplicateOfTaskId: null };

  if (review.action === 'accept') {
    return { status: 'ready', ...unsnoozed };
  }

  if (review.action === 'decline') {
    return { status: 'canceled', ...unsnoozed };
  }

  if (review.action === 'markDuplicate') {
    return { status: 'canceled', snoozedUntil: null, duplicateOfTaskId: review.duplicateOfTaskId };
  }

  return { status: 'inbox', snoozedUntil: review.snoozedUntil, duplicateOfTaskId: null };
}

function toLaterToday(zonedNow: Temporal.ZonedDateTime): Temporal.ZonedDateTime {
  const later = zonedNow.add({ hours: laterTodayHours });
  const isOnTheHour = later.minute === 0 && later.second === 0 && later.millisecond === 0;
  const hourStart = later.round({ smallestUnit: 'hour', roundingMode: 'floor' });
  return isOnTheHour ? later : hourStart.add({ hours: 1 });
}

function toMorning(today: string, days: number, timeZone: string): Temporal.ZonedDateTime {
  const plainTime = Temporal.PlainTime.from(snoozeMorningTime);
  const date = Temporal.PlainDate.from(today).add({ days });
  return date.toZonedDateTime({ timeZone, plainTime });
}

function toChoice(name: SnoozeChoice['name'], zoned: Temporal.ZonedDateTime): SnoozeChoice {
  const time = zoned.toPlainTime().toString({ smallestUnit: 'minute' });
  return { name, until: zoned.toInstant().toString(), date: zoned.toPlainDate().toString(), time };
}
