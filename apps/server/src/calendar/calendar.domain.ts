import type {
  CalendarConnectionResult,
  CalendarConnectionStart,
  CalendarDay,
  CalendarDayRead,
  CalendarEvent,
  CalendarEventsRead,
  CalendarStatus,
  ChooseBlocksCalendarRequest,
  GoogleCalendar,
  ReadAhead,
} from '@run-my-day/core/calendar';

import type { api } from '../api/api.domain';
import type { AppConfig } from '../app-config.domain';
import type { SignedInUser } from '../authentication/authentication.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type { DatabaseTransaction } from '../database/database.domain';
import type { DayAndTimeRepositoryInterface } from '../day-and-time/day-and-time.domain';
import type { LoggerClientInterface } from '../logging/logging.domain';
import type { CalendarWatchServiceInterface, ChannelIdentity } from './calendar-watch.domain';

export const GOOGLE_CALENDAR_CALLBACK_PATH = '/api/calendar/google/callback';

export function toTokenData(userId: string): string {
  return `refresh-token:${userId}`;
}

export const GOOGLE_CALENDAR_SCOPES = [
  'https://www.googleapis.com/auth/calendar.events.readonly',
  'https://www.googleapis.com/auth/calendar.calendarlist.readonly',
];

export interface CalendarConnection {
  userId: string;
  encryptedRefreshToken: string;
}

export interface StoredCalendarConnection extends CalendarConnection {
  blocksCalendar: GoogleCalendar | null;
  lastReadAt: Date | null;
}

export interface StoredConnectionRow extends CalendarConnection {
  blocksCalendarId: string | null;
  blocksCalendarName: string | null;
  lastReadAt: Date | null;
}

export interface BlocksCalendarChoice {
  userId: string;
  blocksCalendar: GoogleCalendar;
}

export interface CalendarCallbackQuery {
  code?: string;
  state?: string;
  error?: string;
}

export interface GoogleGrant {
  refreshToken: string;
  scopes: string[];
}

export interface CodeExchange {
  code: string;
  codeVerifier: string;
}

export interface CalendarConnectionRepositoryInterface {
  findConnections(userId: string): Promise<StoredCalendarConnection[]>;
  lockConnections(userId: string): Promise<StoredCalendarConnection[]>;
  saveConnection(connection: CalendarConnection): Promise<void>;
  saveBlocksCalendar(choice: BlocksCalendarChoice): Promise<void>;
  saveLastReadAt(userId: string, lastReadAt: Date | null): Promise<void>;
  deleteConnections(userId: string): Promise<CalendarConnection[]>;
}

export interface CalendarEventRepositoryInterface {
  replaceEvents(userId: string, events: CalendarEvent[]): Promise<void>;
  listEvents(userId: string): Promise<CalendarEvent[]>;
  deleteEvents(userId: string): Promise<void>;
}

export interface CalendarSettingsRepositoryInterface {
  findDaysAhead(userId: string): Promise<number>;
  saveDaysAhead(userId: string, daysAhead: number): Promise<void>;
}

export interface ConnectionAttempt {
  codeVerifier: string;
  expiresAt: number;
}

export interface ProofKey {
  codeVerifier: string;
  codeChallenge: string;
}

export interface CalendarCryptoClientInterface {
  createProofKey(): ProofKey;
  sealAttempt(attempt: ConnectionAttempt, associatedData: string): string;
  openAttempt(sealed: string, associatedData: string): ConnectionAttempt;
  createChannel(userId: string): ChannelIdentity;
  openChannel(channel: ChannelIdentity): string;
  encrypt(plaintext: string, associatedData: string): string;
  decrypt(ciphertext: string, associatedData: string): string;
}

export interface AuthorizationRequest {
  state: string;
  codeChallenge: string;
}

export interface GoogleOAuthClientInterface {
  createAuthorizationUrl(request: AuthorizationRequest): string;
  exchangeCode(exchange: CodeExchange): Promise<GoogleGrant>;
  revokeToken(token: string): Promise<void>;
  refreshAccessToken(refreshToken: string): Promise<string>;
}

export interface GoogleCalendarListClientInterface {
  listCalendars(accessToken: string): Promise<GoogleCalendar[]>;
}

export interface CalendarListEntry {
  id: string;
  summary?: string;
  summaryOverride?: string;
  primary?: boolean;
}

export interface CalendarEventsReadRequest {
  accessToken: string;
  calendarId: string;
  timeMin: string;
  timeMax: string;
}

export interface GoogleCalendarEventsClientInterface {
  listEvents(request: CalendarEventsReadRequest): Promise<CalendarEvent[]>;
}

export type UnlistedCalendarsState = 'clientRefused' | 'reconnectNeeded' | 'calendarsUnavailable';

export interface CalendarListServiceInterface {
  findConnectedStatus(connection: StoredCalendarConnection): Promise<CalendarStatus>;
}

export interface CalendarListServiceInput {
  signedInUser: SignedInUser;
  loggerClient: LoggerClientInterface;
  calendarSettingsRepository: CalendarSettingsRepositoryInterface;
  calendarAccessTokenService: CalendarAccessTokenServiceInterface;
  googleCalendarListClient: GoogleCalendarListClientInterface;
}

export interface CalendarAccessTokenServiceInterface {
  createAccessToken(encryptedRefreshToken: string): Promise<string>;
}

export interface CalendarAccessTokenServiceInput {
  signedInUser: SignedInUser;
  calendarCryptoClient: CalendarCryptoClientInterface;
  googleOAuthClient: GoogleOAuthClientInterface;
}

export interface GoogleEventsRead {
  events: CalendarEvent[];
  readAt: Date;
}

export interface CalendarEventsReadServiceInterface {
  readEvents(): Promise<CalendarEventsRead>;
  readDay(day: CalendarDay): Promise<CalendarDayRead>;
  chooseBlocksCalendar(blocksCalendar: GoogleCalendar): Promise<void>;
}

export interface CalendarEventsReadServiceInput {
  signedInUser: SignedInUser;
  calendarConnectionRepository: CalendarConnectionRepositoryInterface;
  calendarEventRepository: CalendarEventRepositoryInterface;
  calendarSettingsRepository: CalendarSettingsRepositoryInterface;
  calendarAccessTokenService: CalendarAccessTokenServiceInterface;
  googleCalendarEventsClient: GoogleCalendarEventsClientInterface;
  dayAndTimeRepository: DayAndTimeRepositoryInterface;
  clockClient: ClockClientInterface;
  loggerClient: LoggerClientInterface;
}

export interface CalendarServiceInterface {
  findStatus(): Promise<CalendarStatus>;
  startConnection(): CalendarConnectionStart;
  finishConnection(query: CalendarCallbackQuery): Promise<CalendarConnectionResult>;
  disconnect(): Promise<CalendarStatus>;
  chooseBlocksCalendar(request: ChooseBlocksCalendarRequest): Promise<CalendarStatus>;
}

export interface CalendarConnectionRepositoryInput {
  databaseTransaction: DatabaseTransaction;
}

export interface CalendarEventRepositoryInput {
  databaseTransaction: DatabaseTransaction;
}

export interface CalendarSettingsServiceInterface {
  saveReadAhead(readAhead: ReadAhead): Promise<ReadAhead>;
}

export interface CalendarSettingsServiceInput {
  signedInUser: SignedInUser;
  calendarSettingsRepository: CalendarSettingsRepositoryInterface;
}

export interface CalendarSettingsRepositoryInput {
  databaseTransaction: DatabaseTransaction;
}

export interface CalendarServiceInput {
  config: AppConfig;
  signedInUser: SignedInUser;
  calendarConnectionRepository: CalendarConnectionRepositoryInterface;
  calendarEventRepository: CalendarEventRepositoryInterface;
  calendarCryptoClient: CalendarCryptoClientInterface;
  googleOAuthClient: GoogleOAuthClientInterface;
  calendarListService: CalendarListServiceInterface;
  calendarEventsReadService: CalendarEventsReadServiceInterface;
  calendarWatchService: CalendarWatchServiceInterface;
  clockClient: ClockClientInterface;
  loggerClient: LoggerClientInterface;
}

export interface CalendarControllerInput {
  userTransactionMiddleware: { signedInApi: ReturnType<typeof api.use> };
}
