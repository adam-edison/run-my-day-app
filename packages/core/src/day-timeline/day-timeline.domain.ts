import type { Temporal } from 'temporal-polyfill';

import type { CalendarEventsRead } from '../calendar/calendar.domain';
import type {
  DayAndTimeHistory,
  DayAndTimeHistoryApiInterface,
  DayAndTimeVersion,
} from '../day-and-time/day-and-time.domain';

export interface CalendarEventsApiInterface {
  findEvents(): Promise<CalendarEventsRead>;
}

export interface DayTimelineApis {
  calendarApi: CalendarEventsApiInterface;
  dayAndTimeApi: DayAndTimeHistoryApiInterface;
}

interface DayTimelineLists {
  calendarRead: CalendarEventsRead;
  dayAndTimeHistory: DayAndTimeVersion[];
}

export interface DayTimelineInput extends DayTimelineLists {
  deviceTimeZone: string;
  now: string;
  isRunGoing: boolean;
}

export interface DayPageInput extends DayTimelineInput {
  daysFromToday: number;
}

export interface TimelineEvent {
  id: string;
  title: string;
  date: string;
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
}

export interface DayPage {
  title: string;
  emptyText: string;
  rows: DayRow[];
  hasPreviousDay: boolean;
  hasNextDay: boolean;
}

export interface HomeDay {
  dateText: string;
  isEmpty: boolean;
  now: { title: string; detail: string };
  next: { title: string; time: string } | null;
}

interface DayTimelineContext {
  lists: DayTimelineLists | null;
}

export type DayTimelineEvent =
  { type: 'refreshed' } | { type: 'loaded'; lists: DayTimelineLists } | { type: 'loadFailed' };

export interface DayTimelineMachineTypes {
  context: DayTimelineContext;
  events: DayTimelineEvent;
}
