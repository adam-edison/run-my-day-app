import type {
  CalendarConnectionResult,
  CalendarConnectionStart,
  CalendarStatus,
  ChooseBlocksCalendarRequest,
} from '../calendar/calendar.domain';

export type ChooseBlocksCalendarResult =
  { type: 'chosen'; status: CalendarStatus } | { type: 'calendarMissing' };

export interface CalendarApiInterface {
  findCalendarStatus(signal: AbortSignal): Promise<CalendarStatus>;
  startCalendarConnection(signal: AbortSignal): Promise<CalendarConnectionStart>;
  disconnectCalendar(signal: AbortSignal): Promise<CalendarStatus>;
  chooseBlocksCalendar(
    request: ChooseBlocksCalendarRequest,
    signal: AbortSignal
  ): Promise<ChooseBlocksCalendarResult>;
}

export interface CalendarScreenEffects {
  openAuthorizationPage(address: string): void;
}

export type CalendarMessage =
  | Exclude<CalendarConnectionResult, 'connected'>
  | 'connectFailed'
  | 'disconnectFailed'
  | 'chooseFailed'
  | 'chosenCalendarMissing';

type CalendarScreenPhase =
  'loading' | 'loadFailed' | 'ready' | 'reloading' | 'connecting' | 'disconnecting' | 'choosing';

export interface CalendarScreenState {
  phase: CalendarScreenPhase;
  status: CalendarStatus | null;
  message: CalendarMessage | null;
}

export interface CalendarScreenContext {
  status: CalendarStatus | null;
  message: CalendarMessage | null;
  calendarId: string | null;
}

export type CalendarScreenEvent =
  | { type: 'retried' }
  | { type: 'connectPressed' }
  | { type: 'disconnectPressed' }
  | { type: 'chosen'; calendarId: string };
