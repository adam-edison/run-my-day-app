import type { Block } from '../../../src/block/block.domain';
import type { CalendarEvent } from '../../../src/calendar/calendar.domain';
import type { DayRead } from '../../../src/day-timeline/day-timeline.domain';
import { toDayPage, toHomeDay } from '../../../src/day-timeline/day-timeline';
import type { Routine } from '../../../src/routine/routine.domain';
import type { TaskView } from '../../../src/task-view/task-view.domain';
import type { Task } from '../../../src/task/task.domain';

interface UtcDay {
  now: string;
  events: CalendarEvent[];
  isRunGoing?: boolean;
  lastReadAt?: string | null;
  daysAhead?: number;
  dayRead?: DayRead | null;
  blocks?: Block[];
  tasks?: Task[];
  routines?: Routine[];
  taskViews?: TaskView[];
}

export function timed(title: string, startsAt: string, endsAt: string): CalendarEvent {
  return {
    kind: 'timed',
    googleEventId: `${title} ${startsAt}`,
    title,
    startsAt: `${startsAt}:00.000Z`,
    endsAt: `${endsAt}:00.000Z`,
  };
}

export function readDayPage(day: UtcDay, daysFromToday = 0) {
  return toDayPage({ ...toInput(day), daysFromToday });
}

export function readDayRows(day: UtcDay, daysFromToday = 0): string[] {
  const { rows } = readDayPage(day, daysFromToday);
  return rows.map(({ time, title, detail, isNow }) =>
    [time, title, detail, ...(isNow ? ['now'] : [])].join(' | ')
  );
}

export function readHomeDay(day: UtcDay) {
  return toHomeDay(toInput(day));
}

function toInput({
  now,
  events,
  isRunGoing = false,
  lastReadAt = `${now}:00.000Z`,
  daysAhead = 2,
  dayRead = null,
  blocks = [],
  tasks = [],
  routines = [],
  taskViews = [],
}: UtcDay) {
  return {
    calendarRead: { events, lastReadAt, blocksCalendarReads: [], daysAhead },
    dayAndTimeHistory: [],
    deviceTimeZone: 'UTC',
    now: `${now}:00.000Z`,
    isRunGoing,
    dayRead,
    blocks,
    tasks,
    routines,
    taskViews,
    labels: [],
    blocksOnNow: [],
  };
}
