import { Temporal } from 'temporal-polyfill';

import type { ActivityEvent } from '../activity-log/activity-log.domain';
import { toDayAndTimeHistory, toTimeZoneAt, toUserDate } from '../day-and-time/user-date.helpers';
import type { Due, Task } from '../task/task.domain';
import type {
  HistoryDay,
  HistoryDaysInput,
  HistoryEntry,
  HistoryMoment,
} from './history-screen.domain';

const weekdayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const monthNames = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function toHistoryDays({
  events,
  tasks,
  dayAndTimeHistory,
  deviceTimeZone,
  now,
}: HistoryDaysInput): HistoryDay[] {
  const history = toDayAndTimeHistory(dayAndTimeHistory, deviceTimeZone);
  const today = toUserDate(history, now);
  const newestFirst = [...events].reverse();
  const titles = toEventTitles(newestFirst, tasks);
  const moment = { history, today };
  const entries = newestFirst.map(event => toEntry(event, titles.get(event.id) ?? '', moment));
  return groupByDay(newestFirst, entries, moment);
}

function toEventTitles(newestFirst: ActivityEvent[], tasks: Task[]): Map<string, string> {
  const titleEntries = tasks.map(task => [task.id, task.title] as const);
  const currentTitles = new Map(titleEntries);
  const titles = new Map<string, string>();

  for (const event of newestFirst) {
    const laterTitle = currentTitles.get(event.itemId) ?? '';
    const titleAfter = toTitleAfter(event, laterTitle);
    titles.set(event.id, titleAfter);
    const titleBefore = toTitleBefore(event, titleAfter);
    currentTitles.set(event.itemId, titleBefore);
  }

  return titles;
}

function toTitleAfter(event: ActivityEvent, laterTitle: string): string {
  if (event.eventType === 'deleted') {
    return event.changes.title.old;
  }

  return event.changes.title?.new ?? laterTitle;
}

function toTitleBefore(event: ActivityEvent, titleAfter: string): string {
  if (event.eventType === 'edited') {
    return event.changes.title?.old ?? titleAfter;
  }

  return titleAfter;
}

function toEntry(event: ActivityEvent, title: string, { history }: HistoryMoment): HistoryEntry {
  const instant = Temporal.Instant.from(event.occurredAt);
  const timeZone = toTimeZoneAt(history, event.occurredAt);
  const clock = instant.toZonedDateTimeISO(timeZone).toPlainTime();
  const time = clock.toString({ smallestUnit: 'minute' });
  return { id: event.id, time, title, kind: 'task', change: toChangeText(event) };
}

function toChangeText(event: ActivityEvent): string {
  if (event.eventType !== 'edited') {
    return event.eventType === 'added' ? 'Added' : 'Deleted';
  }

  const { title, steps, due } = event.changes;
  const parts = [
    title === undefined ? '' : `Renamed from ${title.old}`,
    due === undefined ? '' : toDueChangeText(due.new),
    steps === undefined ? '' : 'Steps changed',
  ];
  return parts.filter(part => part !== '').join(' · ');
}

function toDueChangeText(due: Due | null): string {
  if (due === null) {
    return 'Due date removed';
  }

  const date = Temporal.PlainDate.from(due.date);
  const month = monthNames[date.month - 1] ?? '';
  const time = due.time === null ? '' : ` ${due.time}`;
  return `Due ${date.day} ${month} ${date.year}${time}`;
}

function groupByDay(
  newestFirst: ActivityEvent[],
  entries: HistoryEntry[],
  { history, today }: HistoryMoment
): HistoryDay[] {
  const days: HistoryDay[] = [];

  for (const [index, event] of newestFirst.entries()) {
    const date = toUserDate(history, event.occurredAt);
    const entry = entries[index];
    const lastDay = days.at(-1);

    if (entry === undefined) {
      continue;
    }

    if (lastDay?.date === date) {
      lastDay.entries.push(entry);
      continue;
    }

    days.push({ date, label: toDayLabel(date, today), entries: [entry] });
  }

  return days;
}

function toDayLabel(date: string, today: string): string {
  const day = Temporal.PlainDate.from(date);
  const todayDate = Temporal.PlainDate.from(today);
  const weekday = weekdayNames[day.dayOfWeek - 1] ?? '';
  const month = monthNames[day.month - 1] ?? '';
  const year = day.year === todayDate.year ? '' : ` ${day.year}`;
  const dateText = `${weekday} ${day.day} ${month}${year}`;
  const yesterday = todayDate.subtract({ days: 1 }).toString();

  if (date === today) {
    return `Today · ${dateText}`;
  }

  return date === yesterday ? `Yesterday · ${dateText}` : dateText;
}
