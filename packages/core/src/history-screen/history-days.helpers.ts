import { Temporal } from 'temporal-polyfill';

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
import {
  isStepOfExtraCompletion,
  toExtraCompletionTimes,
} from './history-extra-completion.helpers';
import { hasFoundText, isInRange, toFoundRuns } from './history-filter.helpers';
import {
  isRunEvent,
  toCompletions,
  toRunRecords,
  withGoingStepRuns,
} from './history-run-records.helpers';
import { toStepRunText } from './history-run-text.helpers';
import { toHistoryRun } from './history-run-tree.helpers';
import {
  type HistoryCompletion,
  type HistoryDay,
  type HistoryDaysInput,
  type HistoryEntry,
  type HistoryEntryEvent,
  type HistoryFilter,
  historyKindLabels,
  type HistoryMoment,
  type HistoryRun,
  type HistoryRunRecord,
  type HistoryStepRunEvent,
} from './history-screen.domain';
import { toEventTitles } from './history-titles.helpers';

export function toHistoryDays({
  events,
  goingStepRuns,
  tasks,
  routines,
  dayAndTimeHistory,
  deviceTimeZone,
  now,
  filter,
}: HistoryDaysInput): HistoryDay[] {
  const history = toDayAndTimeHistory(dayAndTimeHistory, deviceTimeZone);
  const today = toUserDate(history, now);
  const allEvents = withGoingStepRuns(events, goingStepRuns);
  const records = toRunRecords(allEvents, goingStepRuns);
  const newestFirst = [...allEvents].reverse();
  const eventTitles = toEventTitles(newestFirst, tasks, routines);
  const extraCompletionTimes = toExtraCompletionTimes(allEvents);
  const moment = { history, today, eventTitles, extraCompletionTimes };
  const days: HistoryDay[] = [];

  for (const event of newestFirst) {
    const date = toUserDate(history, event.occurredAt);

    if (!isInRange(date, filter.range, today)) {
      continue;
    }

    const record = isRunEvent(event) ? records.get(event.changes.runId) : undefined;
    const rows = isRunEvent(event)
      ? toRunRows(record, event.id, { filter, moment })
      : toEntryRows(event, { filter, moment });
    const lastDay = days.at(-1);

    if (rows.length > 0 && lastDay?.date === date) {
      lastDay.entries.push(...rows);
    } else if (rows.length > 0) {
      days.push({ date, label: toDayLabel(date, today), entries: rows });
    }
  }

  return days;
}

function toRunRows(
  record: HistoryRunRecord | undefined,
  eventId: string,
  { filter, moment }: { filter: HistoryFilter; moment: HistoryMoment }
): HistoryRun[] {
  if (record?.first.id !== eventId) {
    return [];
  }

  const { titles, relatedTitles } = moment.eventTitles;
  const completions = toCompletions(record);
  const run = toHistoryRun(record.first.changes.runId, record, {
    time: toTimeText(record.first.occurredAt, moment),
    titleOf: ({ id }) => titles.get(id) ?? '',
    taskTitleOf: ({ id, changes }) => relatedTitles.get(id)?.get(changes.taskId) ?? '',
    toStepEntry: stepRun => {
      const completion = completions.get(stepRun.id);
      return toEntry(stepRun, moment, completion);
    },
  });
  return toFoundRuns(run, filter);
}

function toEntryRows(
  event: HistoryEntryEvent,
  { filter, moment }: { filter: HistoryFilter; moment: HistoryMoment }
): HistoryEntry[] {
  const isOfRun = 'runId' in event && event.runId !== undefined;

  if (isOfRun || isStepOfExtraCompletion(event, moment.extraCompletionTimes)) {
    return [];
  }

  const title = moment.eventTitles.titles.get(event.id) ?? '';
  const texts = [title, ...toChangeSearchTexts(event), historyKindLabels[event.itemType]];
  return hasFoundText(texts, filter) ? [toEntry(event, moment)] : [];
}

function toEntry(
  event: HistoryEntryEvent | HistoryStepRunEvent,
  moment: HistoryMoment,
  completion: HistoryCompletion | null = null
): HistoryEntry {
  const { id, itemType: kind, occurredAt } = event;
  const { history, today, eventTitles } = moment;
  const time = toTimeText(occurredAt, moment);
  const title = eventTitles.titles.get(id) ?? '';
  const date = toUserDate(history, occurredAt);
  const details = toEntryDetails(event, {
    today,
    dayLabel: toDayLabel(date, today),
    time,
    title,
    relatedTitles: eventTitles.relatedTitles.get(id) ?? new Map<string, string>(),
    completion,
  });
  const change = event.eventType === 'run' ? toStepRunText(event) : toChangeText(event);
  return { id, time, title, kind, change, details };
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
