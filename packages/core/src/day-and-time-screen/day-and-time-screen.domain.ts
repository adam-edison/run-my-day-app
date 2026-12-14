import type {
  DayAndTimeHistoryApiInterface,
  DayAndTimeRejection,
  DayAndTimeVersion,
  DayOfTheWeek,
  SaveDayAndTimeRequest,
  TimeZoneMode,
} from '../day-and-time/day-and-time.domain';

export type SaveDayAndTimeResult =
  | { type: 'saved'; version: DayAndTimeVersion }
  | { type: 'rejected'; rejection: DayAndTimeRejection };

export interface DayAndTimeApiInterface extends DayAndTimeHistoryApiInterface {
  saveDayAndTime(
    request: SaveDayAndTimeRequest,
    signal: AbortSignal
  ): Promise<SaveDayAndTimeResult>;
}

export interface DayAndTimeDraft {
  dayStartsAt: string;
  timeZoneMode: TimeZoneMode;
  timeZone: string | null;
  firstDayOfWeek: DayOfTheWeek;
}

type DayAndTimeScreenPhase = 'loading' | 'loadFailed' | 'ready' | 'saving';

interface DayAndTimeScreenContents {
  draft: DayAndTimeDraft;
  timeZoneError: string | null;
  rejection: DayAndTimeRejection | null;
  saveUnconfirmed: boolean;
}

export interface DayAndTimeScreenState extends DayAndTimeScreenContents {
  phase: DayAndTimeScreenPhase;
}

interface DayAndTimeScreenContext extends DayAndTimeScreenContents {
  deviceTimeZone: string;
}

export type DayAndTimeRequestEvent =
  | { type: 'loaded'; history: DayAndTimeVersion[] }
  | { type: 'loadFailed' }
  | { type: 'saved'; version: DayAndTimeVersion }
  | { type: 'saveRefused'; rejection: DayAndTimeRejection }
  | { type: 'saveUnconfirmed' };

type DayAndTimeScreenEvent =
  | { type: 'retried' }
  | { type: 'chosen'; change: Partial<DayAndTimeDraft> }
  | DayAndTimeRequestEvent;

type AutomaticTimeZoneEvent =
  { type: 'checkRequested'; deviceTimeZone: string } | DayAndTimeRequestEvent;

interface AutomaticTimeZoneContext {
  deviceTimeZone: string;
  request: SaveDayAndTimeRequest | null;
}

export interface AutomaticTimeZoneMachineTypes {
  context: AutomaticTimeZoneContext;
  events: AutomaticTimeZoneEvent;
}

export interface AutomaticTimeZonePieceInput {
  context: AutomaticTimeZoneContext;
  event: AutomaticTimeZoneEvent;
}

export interface DayAndTimeScreenMachineTypes {
  context: DayAndTimeScreenContext;
  events: DayAndTimeScreenEvent;
}

export interface DayAndTimeScreenPieceInput {
  context: DayAndTimeScreenContext;
  event: DayAndTimeScreenEvent;
}

export interface FirstUseSettingsInput {
  dayAndTimeApi: DayAndTimeApiInterface;
  deviceTimeZone: string;
  signal: AbortSignal;
}
