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
import { toRunEndedText, toStepRunCounts, toStepRunText } from './history-run-text.helpers';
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
  const stepRunCounts = toStepRunCounts(events);
  const moment = { history, today, stepRunCounts };
  const days: HistoryDay[] = [];

  for (const event of newestFirst) {
    const title = titles.get(event.id) ?? '';
    const related = relatedTitles.get(event.id) ?? new Map<string, string>();
    const date = toUserDate(history, event.occurredAt);
    const change = toChangeText(event, stepRunCounts);
    const shownTexts = {
      title,
      routineName: event.eventType === 'run' ? event.changes.routineName : null,
      kind: event.itemType,
      change,
    };
    const lastDay = days.at(-1);

    if (!isShown(shownTexts, date, { filter, today })) {
      continue;
    }

    const dayLabel = toDayLabel(date, today);
    const entry = toEntry(event, { title, related, dayLabel, change }, moment);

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
    dayLabel,
    change,
  }: { title: string; related: Map<string, string>; dayLabel: string; change: string },
  moment: HistoryMoment
): HistoryEntry {
  const instant = Temporal.Instant.from(event.occurredAt);
  const timeZone = toTimeZoneAt(moment.history, event.occurredAt);
  const time = toClockText(instant, timeZone);
  const detailsMoment = { today: moment.today, dayLabel, time, title, relatedTitles: related };
  const details = toEntryDetails(event, detailsMoment);
  const routineName = event.eventType === 'run' ? event.changes.routineName : null;
  return { id: event.id, time, title, kind: event.itemType, routineName, change, details };
}

function toChangeText(event: ActivityEvent, stepRunCounts: Map<string, number>): string {
  if (event.eventType === 'runEnded') {
    if ('runId' in event.changes) {
      const { runId, outcome, completedSteps } = event.changes;
      return toRunEndedText(completedSteps ?? stepRunCounts.get(runId) ?? 0, outcome);
    }
    return toRoutineEndText(event);
  }

  if (event.eventType === 'run') {
    return toStepRunText(event);
  }

  if (event.itemType === 'routine') {
    return toRoutineChangeText(event);
  }

  return historyEventTypeTexts[event.eventType];
}

function toRoutineEndText(event: Extract<ActivityEvent, { eventType: 'runEnded' }>): string {
  if (!('outcome' in event.changes) || !('completedSteps' in event.changes)) {
    return historyEventTypeTexts.runEnded;
  }
  const outcome = toOutcomeValue(event.changes.outcome);
  const steps = toCountValue(event.changes.completedSteps);
  if (outcome === '' || steps < 0) {
    return historyEventTypeTexts.runEnded;
  }
  const count = steps === 1 ? '1 step' : `${steps} steps`;
  return outcome === 'complete' ? `Done · ${count}` : `Incomplete · ${count}`;
}

function toRoutineChangeText(event: Extract<ActivityEvent, { itemType: 'routine' }>): string {
  if ((event.eventType as string) === 'runPaused') {
    return 'Paused';
  }
  if ((event.eventType as string) === 'runResumed') {
    return 'Resumed';
  }
  return historyEventTypeTexts[event.eventType];
}

function toOutcomeValue(value: unknown): 'complete' | 'incomplete' | '' {
  if (value === 'complete' || value === 'incomplete') {
    return value;
  }
  if (typeof value === 'object' && value !== null && 'new' in value) {
    const next = (value as { new: unknown }).new;
    if (next === 'complete' || next === 'incomplete') {
      return next;
    }
  }
  return '';
}

function toCountValue(value: unknown): number {
  if (typeof value === 'number') {
    return value;
  }
  if (typeof value === 'object' && value !== null && 'new' in value) {
    const next = (value as { new: unknown }).new;
    if (typeof next === 'number') {
      return next;
    }
  }
  return -1;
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
