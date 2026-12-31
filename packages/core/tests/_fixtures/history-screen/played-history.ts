import type { ActivityEvent } from '../../../src/activity-log/activity-log';
import {
  type HistoryListItem,
  type HistoryRange,
  type HistoryStepRunEvent,
  listHistoryEntries,
  toHistoryDays,
  toHistoryListItems,
} from '../../../src/history-screen/history-screen';
import {
  type LoggedRunEnd,
  type LoggedRunStart,
  toRunEndedEvents,
  toRunStartedEvent,
} from '../../../src/routine-run/routine-run';
import type { Task } from '../../../src/task/task';
import type { toRunLogApi } from '../routine-run/routine-run';

interface PlayedHistory {
  events: ActivityEvent[];
  tasks?: Task[];
  goingStepRuns?: HistoryStepRunEvent[];
  search?: string;
  pressed?: string[];
  range?: HistoryRange;
}

export function readHistoryDays(history: PlayedHistory): string[] {
  return toPlayedItems(history).days.map(({ label }) => label);
}

export function toLoggedEvents({
  recordRunStart,
  recordRunEnd,
}: ReturnType<typeof toRunLogApi>): ActivityEvent[] {
  const starts = recordRunStart.mock.calls.map(([record]) => record);
  const ends = recordRunEnd.mock.calls.map(([record]) => record);
  return toEventsOfRuns({ starts, ends });
}

export function toEventsOfRuns({
  starts,
  ends,
}: {
  starts: LoggedRunStart[];
  ends: LoggedRunEnd[];
}): ActivityEvent[] {
  const events = [...starts.map(toRunStartedEvent), ...ends.flatMap(toRunEndedEvents)].map(
    event => ({ ...event, id: crypto.randomUUID() })
  );
  return events.sort((one, other) => one.occurredAt.localeCompare(other.occurredAt));
}

export function readHistory(history: PlayedHistory): string[] {
  return toPlayedItems(history).items.flatMap(item => {
    if (item.type === 'day') {
      return [];
    }

    if (item.type === 'part') {
      const { part, depth } = item;
      const change = part.type === 'step' ? part.entry.change : part.change;
      return [`${'  '.repeat(depth)}${part.name}: ${change}`];
    }

    const { time, title, change } = item.type === 'run' ? item.run : item.entry;
    return [`${time} ${title}: ${change}`];
  });
}

export function readStepDetails(history: PlayedHistory, name: string): string[] {
  const { days, items } = toPlayedItems(history);
  const step = items.filter(item => toRowName(item) === name).at(-1);
  const {
    title = '',
    heading = '',
    fields = [],
  } = listHistoryEntries(days).find(({ id }) => id === step?.id)?.details ?? {};
  const lines = fields.map(field => {
    const value = field.type === 'value' ? field.value : field.after;
    return `${field.label}: ${value.type === 'text' ? value.text : value.items.join(', ')}`;
  });
  return [title, heading, ...lines];
}

function toPlayedItems({
  events,
  tasks = [],
  goingStepRuns = [],
  search = '',
  pressed = [],
  range = 'allTime',
}: PlayedHistory) {
  const filter = { search, range };
  const days = toHistoryDays({
    events,
    goingStepRuns,
    tasks,
    routines: [],
    dayAndTimeHistory: [],
    deviceTimeZone: 'UTC',
    now: new Date().toISOString(),
    filter,
  });
  let pressedIds: string[] = [];
  let items: HistoryListItem[] = [];

  for (const name of [null, ...pressed]) {
    const row = items.find(item => toRowName(item) === name);
    pressedIds = row === undefined ? pressedIds : toPressed(pressedIds, row.id);
    items = toHistoryListItems(days, { filter, pressedIds, pressedIdsInSearch: pressedIds });
  }

  return { days, items };
}

function toPressed(pressedIds: string[], id: string): string[] {
  return pressedIds.includes(id)
    ? pressedIds.filter(pressedId => pressedId !== id)
    : [...pressedIds, id];
}

function toRowName(item: HistoryListItem): string {
  if (item.type === 'part') {
    return item.part.name;
  }

  if (item.type === 'day') {
    return '';
  }

  return item.type === 'run' ? item.run.title : item.entry.title;
}
