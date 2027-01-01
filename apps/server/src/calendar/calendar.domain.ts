import type {
  BlocksCalendar,
  CalendarConnectionResult,
  CalendarConnectionStart,
  CalendarDay,
  CalendarDayRead,
  CalendarEvent,
  CalendarEventsRead,
  CalendarStatus,
  ConnectedCalendarStatus,
  ChooseBlocksCalendarsRequest,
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
import type { BlocksCalendarRepositoryInterface } from './blocks-calendar.domain';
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

export interface EventReplacement {
  userId: string;
  calendarId: string;
  events: CalendarEvent[];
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
  findConnections(userId: string): Promise<CalendarConnection[]>;
  lockConnections(userId: string): Promise<CalendarConnection[]>;
  saveConnection(connection: CalendarConnection): Promise<void>;
  deleteConnections(userId: string): Promise<CalendarConnection[]>;
}

export interface CalendarEventRepositoryInterface {
  replaceEvents(replacement: EventReplacement): Promise<void>;
  listEvents(userId: string): Promise<CalendarEvent[]>;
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
  findConnectedStatus(connection: CalendarConnection): Promise<CalendarStatus>;
  findBlocksCalendars(calendars: GoogleCalendar[]): Promise<BlocksCalendar[]>;
  pickCalendars(status: ConnectedCalendarStatus, calendarIds: string[]): GoogleCalendar[];
}

export interface CalendarListServiceInput {
  signedInUser: SignedInUser;
  loggerClient: LoggerClientInterface;
  blocksCalendarRepository: BlocksCalendarRepositoryInterface;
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
  calendarId: string;
  events: CalendarEvent[];
}

export interface CalendarEventsReadServiceInterface {
  readEvents(): Promise<CalendarEventsRead>;
  readDay(day: CalendarDay): Promise<CalendarDayRead>;
  chooseBlocksCalendars(chosen: GoogleCalendar[]): Promise<void>;
}

export interface CalendarEventsReadServiceInput {
  signedInUser: SignedInUser;
  calendarConnectionRepository: CalendarConnectionRepositoryInterface;
  blocksCalendarRepository: BlocksCalendarRepositoryInterface;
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
  chooseBlocksCalendars(request: ChooseBlocksCalendarsRequest): Promise<CalendarStatus>;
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
  blocksCalendarRepository: BlocksCalendarRepositoryInterface;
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
