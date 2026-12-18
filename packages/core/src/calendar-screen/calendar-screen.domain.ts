import type {
  CalendarConnectionResult,
  CalendarConnectionStart,
  CalendarStatus,
} from '../calendar/calendar.domain';

export interface CalendarApiInterface {
  findCalendarStatus(signal: AbortSignal): Promise<CalendarStatus>;
  startCalendarConnection(signal: AbortSignal): Promise<CalendarConnectionStart>;
  disconnectCalendar(signal: AbortSignal): Promise<CalendarStatus>;
}

export interface CalendarScreenEffects {
  openAuthorizationPage(address: string): void;
}

export type CalendarMessage =
  Exclude<CalendarConnectionResult, 'connected'> | 'connectFailed' | 'disconnectFailed';

type CalendarScreenPhase = 'loading' | 'loadFailed' | 'ready' | 'connecting' | 'disconnecting';

export interface CalendarScreenState {
  phase: CalendarScreenPhase;
  status: CalendarStatus | null;
  message: CalendarMessage | null;
}

export interface CalendarScreenContext {
  status: CalendarStatus | null;
  message: CalendarMessage | null;
}

export type CalendarScreenEvent =
  { type: 'retried' } | { type: 'connectPressed' } | { type: 'disconnectPressed' };
