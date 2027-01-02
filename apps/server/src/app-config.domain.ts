import type { GoogleCalendarSetting } from '@run-my-day/core/calendar';
import type { TypedEnvSchema } from 'varlock/env';

import type { DatabaseConnection } from './database/database.domain';

export type AppSettings = Required<
  Pick<
    TypedEnvSchema,
    | 'PORT'
    | 'DATABASE_HOST'
    | 'DATABASE_PORT'
    | 'DATABASE_NAME'
    | 'DATABASE_APP_USER'
    | 'DATABASE_APP_PASSWORD'
    | 'DATABASE_AUTH_USER'
    | 'DATABASE_AUTH_PASSWORD'
    | 'BETTER_AUTH_SECRET'
    | 'BETTER_AUTH_URL'
    | 'AUTHENTICATION_SIGN_UPS_PER_HOUR'
    | 'CALENDAR_CHECK_MINUTES'
    | 'LOG_FORMAT'
    | 'LOG_LEVEL'
    | ImageStorageSettingName
  >
> &
  Pick<
    TypedEnvSchema,
    | 'INVITATION_CODE_REQUIRED'
    | 'SENTRY_DSN'
    | 'WEB_DIRECTORY'
    | 'TAILSCALE_HOST'
    | 'TAILSCALE_HTTPS_PORT'
    | 'GOOGLE_CLIENT_ID'
    | 'GOOGLE_CLIENT_SECRET'
    | 'CALENDAR_TOKEN_ENCRYPTION_KEY'
    | 'CALENDAR_PUSH_ADDRESS'
  >;

type ImageStorageSettingName =
  | 'IMAGE_STORAGE_ENDPOINT'
  | 'IMAGE_STORAGE_REGION'
  | 'IMAGE_STORAGE_BUCKET'
  | 'IMAGE_STORAGE_ACCESS_KEY_ID'
  | 'IMAGE_STORAGE_SECRET_ACCESS_KEY';

export type ImageStorageSettings = Required<Pick<TypedEnvSchema, ImageStorageSettingName>>;

export type OwnerSettings = Required<
  Pick<
    TypedEnvSchema,
    | 'DATABASE_HOST'
    | 'DATABASE_PORT'
    | 'DATABASE_NAME'
    | 'DATABASE_OWNER_USER'
    | 'DATABASE_OWNER_PASSWORD'
  >
>;

export type MigrationSettings = OwnerSettings &
  Required<Pick<TypedEnvSchema, 'DATABASE_APP_USER' | 'DATABASE_AUTH_USER'>>;

export type RestoreSettings = OwnerSettings &
  ImageStorageSettings &
  Required<Pick<TypedEnvSchema, 'LOG_LEVEL' | 'LOG_FORMAT' | 'BACKUP_DIRECTORY'>>;

export type MaintenanceSettings = RestoreSettings &
  MigrationSettings &
  Required<Pick<TypedEnvSchema, 'BACKUP_PUBLIC_KEY'>> &
  Pick<TypedEnvSchema, 'SENTRY_DSN'>;

interface LogConfig {
  level: AppSettings['LOG_LEVEL'];
  format: AppSettings['LOG_FORMAT'];
}

export interface SentryConfig {
  dsn: string | undefined;
  release: string;
}

export interface RateLimitConfig {
  windowMilliseconds: number;
  requestsPerWindow: number;
}

export interface AppDatabaseConfig {
  appUser: string;
  appUrl: string;
  authUrl: string;
  timeoutMilliseconds: number;
}

interface AuthenticationConfig {
  secret: string;
  baseUrl: string;
  trustedOrigins: string[];
  signUpsPerHour: number;
  isInvitationCodeRequired: boolean;
}

export interface ImageStorageConfig {
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
}

export interface GoogleEndpoints {
  authorization: string;
  token: string;
  revoke: string;
  calendar: string;
}

export interface GoogleCalendarCredentials {
  clientId: string;
  clientSecret: string;
  tokenEncryptionKey: Buffer;
}

export interface GoogleCalendarConfig {
  credentials: GoogleCalendarCredentials | null;
  missingSettings: GoogleCalendarSetting[];
  redirectUri: string;
  notificationsAddress: string | null;
  endpoints: GoogleEndpoints;
  checkIntervalMilliseconds: number;
}

export interface AppConfig {
  version: string;
  port: number;
  log: LogConfig;
  sentry: SentryConfig;
  rateLimit: RateLimitConfig;
  database: AppDatabaseConfig;
  authentication: AuthenticationConfig;
  imageStorage: ImageStorageConfig;
  googleCalendar: GoogleCalendarConfig;
  webDirectory?: string;
}

export interface RestoreConfig {
  log: LogConfig;
  database: { owner: DatabaseConnection };
  backup: { directory: string };
  imageStorage: ImageStorageConfig;
}

export interface DatabaseMaintenanceConfig extends RestoreConfig {
  sentry: SentryConfig;
  database: RestoreConfig['database'] & { migrationUrl: string; timeoutMilliseconds: number };
  backup: RestoreConfig['backup'] & { publicKey: string };
}
