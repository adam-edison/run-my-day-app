import type { Temporal } from 'temporal-polyfill';

import type { BlockScreenLists, BlockScreenMoment } from '../block-screen/block-screen.domain';
import type {
  CalendarDay,
  CalendarDayRead,
  CalendarEvent,
  CalendarEventsRead,
} from '../calendar/calendar.domain';
import type { DayAndTimeHistory, DayAndTimeVersion } from '../day-and-time/day-and-time.domain';
import type { PlanViewMoment } from '../plan-view/plan-view.domain';

export interface CalendarEventsApiInterface {
  findEvents(signal: AbortSignal): Promise<CalendarEventsRead>;
  readDay(day: CalendarDay, signal: AbortSignal): Promise<CalendarDayRead>;
}

export interface DayRead {
  date: string;
  events: CalendarEvent[] | null;
  hasFailed: boolean;
}

export type DayReadState = 'ready' | 'loading' | 'failed';

export interface DayTimelineInput {
  calendarRead: CalendarEventsRead;
  dayAndTimeHistory: DayAndTimeVersion[];
  deviceTimeZone: string;
  now: string;
  isRunGoing: boolean;
  dayRead: DayRead | null;
}

export type HomeDayInput = DayTimelineInput & BlockScreenMoment;

export type DayPageInput = HomeDayInput & PlanViewMoment & { daysFromToday: number };

export type ShownDayInput = DayTimelineInput & { daysFromToday: number };

export interface ShownDay {
  date: string;
  isToday: boolean;
  isCovered: boolean;
  needsRead: boolean;
}

export interface TimelineEvent {
  id: string;
  title: string;
  firstDate: string;
  lastDate: string;
  startsAt: Temporal.Instant;
  endsAt: Temporal.Instant;
}

export interface TimelineMoment {
  history: DayAndTimeHistory;
  timeZone: string;
  now: Temporal.Instant;
  today: string;
  events: TimelineEvent[];
  eventOnNow: TimelineEvent | null;
  nextEvent: TimelineEvent | null;
}

export interface DayRow {
  id: string;
  time: string;
  title: string;
  detail: string;
  isNow: boolean;
  isOver: boolean;
  blockId: string | null;
}

export interface DayPage {
  title: string;
  emptyText: string;
  rows: DayRow[];
  readState: DayReadState;
}

export interface HomeDay {
  dateText: string;
  isEmpty: boolean;
  readState: DayReadState;
  now: { title: string; detail: string };
  next: { title: string; time: string; blockId: string | null } | null;
}

interface DayTimelineContext {
  lists: BlockScreenLists | null;
}

export type DayTimelineEvent =
  { type: 'refreshed' } | { type: 'loaded'; lists: BlockScreenLists } | { type: 'loadFailed' };

export interface DayTimelineMachineTypes {
  context: DayTimelineContext;
  events: DayTimelineEvent;
}

interface DayReadContext {
  read: DayRead | null;
}

export type DayReadEvent =
  | { type: 'dayShown'; date: string | null }
  | { type: 'readAgain' }
  | { type: 'dayRead'; events: CalendarEvent[] }
  | { type: 'readFailed' };

export interface DayReadMachineTypes {
  context: DayReadContext;
  events: DayReadEvent;
}
