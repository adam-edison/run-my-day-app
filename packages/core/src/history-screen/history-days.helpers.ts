import { Temporal } from 'temporal-polyfill';

import type { ActivityEvent } from '../activity-log/activity-log.domain';
import {
  toClockText,
  toDayAndTimeHistory,
  toShortDayName,
  toTimeZoneAt,
  toUserDate,
} from '../day-and-time/user-date.helpers';
import { toDayText } from '../task/due-text.helpers';
import { historyEventTypeTexts, toEntryDetails } from './history-entry-details.helpers';
import { isShown } from './history-filter.helpers';
import { toEventTitles } from './history-titles.helpers';
import {
  toLoopEndedText,
  toRunEndedText,
  toDoneStepCounts,
  toStepRunText,
} from './history-run-text.helpers';
import type {
  HistoryDay,
  HistoryDaysInput,
  HistoryEntry,
  HistoryMoment,
} from './history-screen.domain';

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
  const doneStepCounts = toDoneStepCounts(events);
  const moment = { history, today, doneStepCounts };
  const days: HistoryDay[] = [];

  for (const event of newestFirst) {
    const title = titles.get(event.id) ?? '';
    const related = relatedTitles.get(event.id) ?? new Map<string, string>();
    const date = toUserDate(history, event.occurredAt);
    const shownTexts = {
      title,
      routineName: event.eventType === 'run' ? event.changes.routineName : null,
      kind: event.itemType,
      change: toChangeText(event, doneStepCounts),
    };
    const lastDay = days.at(-1);

    if (!isShown(shownTexts, date, { filter, today })) {
      continue;
    }

    const dayLabel = toDayLabel(date, today);
    const entry = toEntry(event, { title, related, dayLabel }, moment);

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
  { title, related, dayLabel }: { title: string; related: Map<string, string>; dayLabel: string },
  moment: HistoryMoment
): HistoryEntry {
  const instant = Temporal.Instant.from(event.occurredAt);
  const timeZone = toTimeZoneAt(moment.history, event.occurredAt);
  const time = toClockText(instant, timeZone);
  const change = toChangeText(event, moment.doneStepCounts);
  const detailsMoment = { today: moment.today, dayLabel, time, title, relatedTitles: related };
  const details = toEntryDetails(event, detailsMoment);
  const routineName = event.eventType === 'run' ? event.changes.routineName : null;
  return { id: event.id, time, title, kind: event.itemType, routineName, change, details };
}

function toChangeText(event: ActivityEvent, doneStepCounts: Map<string, number>): string {
  if (event.eventType === 'runEnded') {
    const { runId, outcome } = event.changes;
    return toRunEndedText(doneStepCounts.get(runId) ?? 0, outcome);
  }

  if (event.eventType === 'run') {
    return toStepRunText(event);
  }

  if (event.eventType === 'loopEnded') {
    return toLoopEndedText(event);
  }

  return historyEventTypeTexts[event.eventType];
}

function toDayLabel(date: string, today: string): string {
  const weekday = toShortDayName(date);
  const dateText = `${weekday} ${toDayText(date, today)}`;
  const yesterday = Temporal.PlainDate.from(today).subtract({ days: 1 }).toString();

  if (date === today) {
    return `Today · ${dateText}`;
  }

  return date === yesterday ? `Yesterday · ${dateText}` : dateText;
}
