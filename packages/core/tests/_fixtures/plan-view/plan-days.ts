import type { BlockScreenLists } from '../../../src/block-screen/block-screen';
import type { CalendarEvent } from '../../../src/calendar/calendar.domain';
import {
  type BlockOnNow,
  type PlanViewMoment,
  type PlanViewPage,
  type PlanViewSpan,
  toPlanViewPage,
  toPlanViewSource,
} from '../../../src/plan-view/plan-view';
import type { Task } from '../../../src/task/task';
import type { CalendarDay } from '../block-run/calendar-day';
import { toTask } from '../routine-editor/ready-routine-editor';

interface PlanDaysInput extends Partial<Omit<BlockScreenLists, 'calendarRead'>> {
  now: string;
  events: CalendarEvent[];
  lastReadAt?: string | null;
  daysAhead?: number;
  blocksOnNow?: BlockOnNow[];
}

export function toPlanMoment({
  now,
  events,
  lastReadAt = `${now}:00.000Z`,
  daysAhead = 7,
  ...lists
}: PlanDaysInput): PlanViewMoment {
  return {
    blocks: [],
    routines: [],
    tasks: [],
    taskViews: [],
    labels: [],
    skippedTasks: [],
    dayAndTimeHistory: [],
    blocksOnNow: [],
    ...lists,
    calendarRead: { events, lastReadAt, blocksCalendarReads: [], daysAhead },
    deviceTimeZone: 'UTC',
    now: `${now}:00.000Z`,
  };
}

export function openPlanView(input: PlanDaysInput, span: PlanViewSpan, move = 0): PlanViewPage {
  const moment = toPlanMoment(input);
  const source = toPlanViewSource(moment);
  return toPlanViewPage(source, { span, move });
}

export function readPlanDay(input: PlanDaysInput, move = 0): string[] {
  const [day] = openPlanView(input, 'day', move).days;
  return (day?.blocks ?? []).flatMap(({ time, name, workText, overMinutes, isNow, rows }) => [
    [
      `${time} ${name}`,
      workText,
      ...(overMinutes > 0 ? [`over by ${overMinutes}`] : []),
      ...(isNow ? ['now'] : []),
    ].join(' | '),
    ...rows.map(({ title, timeText }) => `- ${title}, ${timeText}`),
  ]);
}

export function readOverbooked({ days }: PlanViewPage): string[] {
  return days.flatMap(({ title, blocks }) =>
    blocks.map(({ time, name, overMinutes }) => `${title} | ${time} ${name} | ${overMinutes}`)
  );
}

export function readRunningPlan({ lists, blocksOnNow }: CalendarDay, now: string): string[] {
  return readPlanDay({ ...lists, now, events: lists.calendarRead.events, blocksOnNow });
}

export function toDatedTask(title: string, minutes: number, date: string): Task {
  return { ...toTask(title, minutes * 60), due: { date, time: null, isOptional: false } };
}

export function toEveryWeekTask(title: string, minutes: number, date: string): Task {
  const repeat = {
    type: 'completionDate' as const,
    interval: 1,
    unit: 'weeks' as const,
    ends: { type: 'never' as const },
  };
  return { ...toDatedTask(title, minutes, date), repeat };
}
