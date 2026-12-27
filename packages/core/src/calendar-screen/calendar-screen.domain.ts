import type {
  CalendarConnectionResult,
  CalendarConnectionStart,
  CalendarDay,
  CalendarDayRead,
  CalendarEventsRead,
  CalendarStatus,
  ChooseBlocksCalendarRequest,
  ReadAhead,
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
  saveReadAhead(readAhead: ReadAhead, signal: AbortSignal): Promise<ReadAhead>;
  readEvents(): Promise<CalendarEventsRead>;
  readDay(day: CalendarDay, signal: AbortSignal): Promise<CalendarDayRead>;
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

export type ConnectionStatus = Extract<CalendarStatus, { daysAhead: number }>;

export type ReadAheadProblem = 'outOfRange' | 'saveFailed';

export interface ReadAheadDraft {
  text: string;
  problem: ReadAheadProblem | null;
}

type CalendarScreenPhase =
  | 'loading'
  | 'loadFailed'
  | 'ready'
  | 'reloading'
  | 'connecting'
  | 'disconnecting'
  | 'choosing'
  | 'editingReadAhead'
  | 'savingReadAhead';

export interface CalendarScreenState {
  phase: CalendarScreenPhase;
  status: CalendarStatus | null;
  message: CalendarMessage | null;
  readAheadDraft: ReadAheadDraft;
}

export interface CalendarScreenContext {
  status: CalendarStatus | null;
  lastReadAt: string | null;
  message: CalendarMessage | null;
  readAheadDraft: ReadAheadDraft;
}

export type CalendarScreenEvent =
  | { type: 'retried' }
  | { type: 'eventsRead'; lastReadAt: string | null }
  | { type: 'connectPressed' }
  | { type: 'disconnectPressed' }
  | { type: 'chosen'; calendarId: string }
  | { type: 'readAheadOpened' }
  | { type: 'readAheadChanged'; text: string }
  | { type: 'readAheadClosed' }
  | { type: 'readAheadSaveRequested' };
