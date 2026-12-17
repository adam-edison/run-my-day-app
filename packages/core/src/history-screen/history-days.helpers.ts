import { Temporal } from 'temporal-polyfill';

import type { ActivityEvent } from '../activity-log/activity-log.domain';
import {
  toDayAndTimeHistory,
  toShortDayName,
  toTimeZoneAt,
  toUserDate,
} from '../day-and-time/user-date.helpers';
import { toDayText } from '../task/due-text.helpers';
import { toEndCountText, toRepeatText } from '../task/repeat-text.helpers';
import type { Repeat } from '../task/repeat.domain';
import { formatEstimate } from '../task/task-estimate.helpers';
import { type Due, stepStatusLabels, type Task, taskStatusLabels } from '../task/task.domain';
import { taskPriorityLabels } from '../task/task-priority.domain';
import { isShown } from './history-filter.helpers';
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
  dayAndTimeHistory,
  deviceTimeZone,
  now,
  filter,
}: HistoryDaysInput): HistoryDay[] {
  const history = toDayAndTimeHistory(dayAndTimeHistory, deviceTimeZone);
  const today = toUserDate(history, now);
  const newestFirst = [...events].reverse();
  const titles = toEventTitles(newestFirst, tasks);
  const statusMoments = toStatusMoments(events);
  const stepRunCounts = toStepRunCounts(events);
  const moment = { history, today, statusMoments, stepRunCounts };
  const days: HistoryDay[] = [];

  for (const event of newestFirst) {
    const title = titles.get(event.id) ?? '';
    const entry = toEntry(event, title, moment);
    const date = toUserDate(history, event.occurredAt);
    const lastDay = days.at(-1);

    if (!isShown(entry, date, { filter, today })) {
      continue;
    }

    if (lastDay?.date === date) {
      lastDay.entries.push(entry);
    } else {
      days.push({ date, label: toDayLabel(date, today), entries: [entry] });
    }
  }

  return days;
}

function toStatusMoments(events: ActivityEvent[]): Set<string> {
  const statusEvents = events.filter(event => event.eventType === 'statusChanged');
  const keys = statusEvents.map(toMomentKey);
  return new Set(keys);
}

function toMomentKey(event: ActivityEvent): string {
  return `${event.itemId} ${event.occurredAt}`;
}

function toEventTitles(newestFirst: ActivityEvent[], tasks: Task[]): Map<string, string> {
  const taskEntries = tasks.map(task => [task.id, task.title] as const);
  const stepEntries = tasks.flatMap(task => task.steps.map(step => [step.id, step.title] as const));
  const currentTitles = new Map([...taskEntries, ...stepEntries]);
  const titles = new Map<string, string>();

  for (const event of newestFirst) {
    addStepTitles(event, currentTitles);

    const laterTitle = currentTitles.get(event.itemId) ?? '';
    const titleAfter = toTitleAfter(event, laterTitle);
    titles.set(event.id, titleAfter);
    const titleBefore = toTitleBefore(event, titleAfter);
    currentTitles.set(event.itemId, titleBefore);
  }

  return titles;
}

function addStepTitles(event: ActivityEvent, titles: Map<string, string>): void {
  if (event.itemType !== 'task' || event.eventType === 'statusChanged') {
    return;
  }

  const { steps: stepChange } = event.changes;
  const steps = [...(stepChange?.old ?? []), ...(stepChange?.new ?? [])];

  for (const step of steps) {
    if (!titles.has(step.id)) {
      titles.set(step.id, step.title);
    }
  }
}

function toTitleAfter(event: ActivityEvent, laterTitle: string): string {
  if (event.itemType === 'routine') {
    return event.changes.routineName;
  }

  if (event.eventType === 'deleted') {
    return event.changes.title.old;
  }

  if (event.eventType === 'statusChanged' || event.eventType === 'run') {
    return laterTitle;
  }

  return event.changes.title?.new ?? laterTitle;
}

function toTitleBefore(event: ActivityEvent, titleAfter: string): string {
  if (event.eventType === 'edited') {
    return event.changes.title?.old ?? titleAfter;
  }

  return titleAfter;
}

function toEntry(event: ActivityEvent, title: string, moment: HistoryMoment): HistoryEntry {
  const instant = Temporal.Instant.from(event.occurredAt);
  const timeZone = toTimeZoneAt(moment.history, event.occurredAt);
  const clock = instant.toZonedDateTimeISO(timeZone).toPlainTime();
  const minute = String(clock.minute).padStart(2, '0');
  const change = toChangeText(event, moment);
  const time = `${clock.hour}:${minute}`;
  const routineName = event.eventType === 'run' ? event.changes.routineName : null;
  return { id: event.id, time, title, kind: event.itemType, routineName, change };
}

function toChangeText(event: ActivityEvent, moment: HistoryMoment): string {
  if (event.eventType === 'runStarted') {
    return 'Run started';
  }

  if (event.eventType === 'runEnded') {
    return toRunEndedText(moment.stepRunCounts.get(event.changes.runId) ?? 0);
  }

  if (event.eventType === 'run') {
    return toStepRunText(event);
  }

  if (event.eventType === 'statusChanged') {
    return toStatusChangeText(event);
  }

  if (event.eventType !== 'edited') {
    return event.eventType === 'added' ? 'Added' : 'Deleted';
  }

  const parts = event.itemType === 'task' ? toTaskEditParts(event, moment) : toStepEditParts(event);
  return parts.filter(part => part !== '').join(' · ');
}

function toTaskEditParts(
  event: Extract<ActivityEvent, { itemType: 'task'; eventType: 'edited' }>,
  moment: HistoryMoment
): string[] {
  const { title, priority, notes, steps, stepOrder, due, repeat } = event.changes;
  const momentKey = toMomentKey(event);
  const isStatusMoment = moment.statusMoments.has(momentKey);
  return [
    title === undefined ? '' : `Renamed from ${title.old}`,
    priority === undefined ? '' : `Priority changed to ${taskPriorityLabels[priority.new]}`,
    due === undefined ? '' : toDueChangeText(due.new, moment.today),
    notes === undefined ? '' : 'Notes changed',
    repeat === undefined ? '' : toRepeatChangeText(repeat.new, isStatusMoment),
    steps === undefined ? '' : 'Steps changed',
    stepOrder === undefined ? '' : 'Steps reordered',
  ];
}

function toRepeatChangeText(repeat: Repeat | null, isStatusMoment: boolean): string {
  if (repeat === null) {
    return isStatusMoment ? 'Repeat ended' : 'Repeat removed';
  }

  if (isStatusMoment && repeat.type !== 'specificDates' && repeat.ends.type === 'afterCount') {
    return toEndCountText(repeat.ends);
  }

  const text = toRepeatText(repeat);
  return `Repeats ${text}`;
}

function toStepEditParts(
  event: Extract<ActivityEvent, { itemType: 'step'; eventType: 'edited' }>
): string[] {
  const { title, estimateSeconds, loopCount } = event.changes;
  const estimate =
    estimateSeconds === undefined
      ? ''
      : `Length ${formatEstimate(estimateSeconds.old)} → ${formatEstimate(estimateSeconds.new)}`;
  const loops = loopCount === undefined ? '' : `Loops ${loopCount.old} → ${loopCount.new}`;
  return [title === undefined ? '' : `Renamed from ${title.old}`, estimate, loops];
}

function toStatusChangeText(event: Extract<ActivityEvent, { eventType: 'statusChanged' }>): string {
  if (event.itemType === 'task') {
    return `Status changed to ${taskStatusLabels[event.changes.status.new]}`;
  }

  const label = stepStatusLabels[event.changes.status.new];
  const timeSpent = event.changes.timeSpentSeconds?.new ?? null;
  return timeSpent === null ? label : `${label} · ${formatEstimate(timeSpent)}`;
}

function toDueChangeText(due: Due | null, today: string): string {
  if (due === null) {
    return 'Due date removed';
  }

  const time = due.time === null ? '' : ` ${due.time}`;
  return `Due ${toDayText(due.date, today)}${time}`;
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
