import type {
  CalendarConnectionResult,
  CalendarConnectionStart,
  CalendarStatus,
  ChooseBlocksCalendarRequest,
  GoogleCalendar,
} from '@run-my-day/core/calendar';

import type { api } from '../api/api.domain';
import type { AppConfig } from '../app-config.domain';
import type { SignedInUser } from '../authentication/authentication.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type { DatabaseTransaction } from '../database/database.domain';
import type { LoggerClientInterface } from '../logging/logging.domain';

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
}

export interface StoredConnectionRow extends CalendarConnection {
  blocksCalendarId: string | null;
  blocksCalendarName: string | null;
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
  saveConnection(connection: CalendarConnection): Promise<void>;
  saveBlocksCalendar(choice: BlocksCalendarChoice): Promise<void>;
  deleteConnections(userId: string): Promise<CalendarConnection[]>;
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

export interface CalendarListServiceInterface {
  findConnectedStatus(connection: StoredCalendarConnection): Promise<CalendarStatus>;
}

export interface CalendarListServiceInput {
  signedInUser: SignedInUser;
  loggerClient: LoggerClientInterface;
  calendarCryptoClient: CalendarCryptoClientInterface;
  googleOAuthClient: GoogleOAuthClientInterface;
  googleCalendarListClient: GoogleCalendarListClientInterface;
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

export interface CalendarServiceInput {
  config: AppConfig;
  signedInUser: SignedInUser;
  calendarConnectionRepository: CalendarConnectionRepositoryInterface;
  calendarCryptoClient: CalendarCryptoClientInterface;
  googleOAuthClient: GoogleOAuthClientInterface;
  calendarListService: CalendarListServiceInterface;
  clockClient: ClockClientInterface;
  loggerClient: LoggerClientInterface;
}

export interface CalendarControllerInput {
  userTransactionMiddleware: { signedInApi: ReturnType<typeof api.use> };
}
