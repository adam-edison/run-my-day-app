import { Temporal } from 'temporal-polyfill';

import type { ActivityEvent } from '../activity-log/activity-log.domain';
import {
  toClockText,
  toDayAndTimeHistory,
  toShortDayName,
  toTimeZoneAt,
  toUserDate,
} from '../day-and-time/user-date.helpers';
import { toMonthDayText } from '../task/due-text.helpers';
import { toChangeSearchTexts, toChangeText } from './history-change-text.helpers';
import { toEntryDetails } from './history-entry-details.helpers';
import { isShown } from './history-filter.helpers';
import { toDoneStepCounts, toRunStarts } from './history-run-text.helpers';
import type {
  HistoryDay,
  HistoryDaysInput,
  HistoryEntry,
  HistoryMoment,
  HistoryRunFacts,
} from './history-screen.domain';
import { toEventTitles } from './history-titles.helpers';

export function toHistoryDays({
  events,
  tasks,
  routines,
  dayAndTimeHistory,
  deviceTimeZone,
  now,
  filter,
}: HistoryDaysInput): HistoryDay[] {
  const history = toDayAndTimeHistory(dayAndTimeHistory, deviceTimeZone);
  const today = toUserDate(history, now);
  const newestFirst = [...events].reverse();
  const { titles, relatedTitles } = toEventTitles(newestFirst, tasks, routines);
  const runStarts = toRunStarts(events);
  const doneStepCounts = toDoneStepCounts(events);
  const moment = { history, today, runStarts, doneStepCounts };
  const days: HistoryDay[] = [];

  for (const event of newestFirst) {
    const title = titles.get(event.id) ?? '';
    const related = relatedTitles.get(event.id) ?? new Map<string, string>();
    const date = toUserDate(history, event.occurredAt);
    const texts = [title, ...toChangeSearchTexts(event, doneStepCounts)];
    const lastDay = days.at(-1);

    if (!isShown({ kind: event.itemType, texts }, date, { filter, today })) {
      continue;
    }

    const dayLabel = toDayLabel(date, today);
    const entry = toEntry(event, { title, related, date, dayLabel }, moment);

    if (lastDay?.date === date) {
      lastDay.entries.push(entry);
    } else {
      days.push({ date, label: dayLabel, entries: [entry] });
    }
  }

  return days;
}

function toEntry(
  event: ActivityEvent,
  {
    title,
    related,
    date,
    dayLabel,
  }: { title: string; related: Map<string, string>; date: string; dayLabel: string },
  moment: HistoryMoment
): HistoryEntry {
  const time = toTimeText(event.occurredAt, moment);
  const details = toEntryDetails(event, {
    today: moment.today,
    dayLabel,
    time,
    title,
    relatedTitles: related,
    runFacts: toRunFacts(event, date, moment),
  });
  return { id: event.id, time, title, kind: event.itemType, change: toChangeText(event), details };
}

function toRunFacts(event: ActivityEvent, date: string, moment: HistoryMoment): HistoryRunFacts {
  if (event.eventType !== 'runEnded') {
    return { startedText: null, doneStepCount: 0 };
  }

  const { runId } = event.changes;
  const doneStepCount = moment.doneStepCounts.get(runId) ?? 0;
  const startedAt = moment.runStarts.get(runId);

  if (startedAt === undefined) {
    return { startedText: null, doneStepCount };
  }

  const startDate = toUserDate(moment.history, startedAt);
  const startTime = toTimeText(startedAt, moment);
  const startedText =
    startDate === date ? startTime : `${toDayLabel(startDate, moment.today)}, ${startTime}`;
  return { startedText, doneStepCount };
}

function toTimeText(occurredAt: string, { history }: HistoryMoment): string {
  const instant = Temporal.Instant.from(occurredAt);
  const timeZone = toTimeZoneAt(history, occurredAt);
  return toClockText(instant, timeZone);
}

function toDayLabel(date: string, today: string): string {
  const weekday = toShortDayName(date);
  const dateText = `${weekday}, ${toMonthDayText(date, today)}`;
  const yesterday = Temporal.PlainDate.from(today).subtract({ days: 1 }).toString();

  if (date === today) {
    return `Today, ${dateText}`;
  }

  return date === yesterday ? `Yesterday, ${dateText}` : dateText;
}
