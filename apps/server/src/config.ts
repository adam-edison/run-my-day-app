import { resolve } from 'node:path';

import { z } from 'zod';

import rootPackage from '../../../package.json' with { type: 'json' };
import {
  createDatabaseUrl,
  databaseServerSettingsSchema,
  toDatabaseConnection,
} from './database/database-settings';
import { parseSettings, portSchema, requiredTextSchema } from './settings';

const SERVER_DIRECTORY = resolve(import.meta.dirname, '..');
const MIN_SECRET_LENGTH = 32;
const RATE_LIMIT_WINDOW_MILLISECONDS = 60_000;
const RATE_LIMIT_REQUESTS_PER_WINDOW = 120;

const serverSettingsSchema = databaseServerSettingsSchema.extend({
  PORT: portSchema,
  SERVER_SETUP: z.enum(['one-user', 'many-user']),
  DATABASE_APP_PASSWORD: requiredTextSchema,
  DATABASE_AUTH_PASSWORD: requiredTextSchema,
  BETTER_AUTH_SECRET: z.string().min(MIN_SECRET_LENGTH),
  BETTER_AUTH_URL: z.url(),
  AUTHENTICATION_SIGN_UPS_PER_HOUR: z.coerce.number().int().min(1),
  LOG_FORMAT: z.enum(['json', 'pretty']),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']),
  SENTRY_DSN: z.union([z.url(), z.literal('')]).default(''),
  WEB_DIRECTORY: z.string().default(''),
  BACKUP_DIRECTORY: z.string().default(''),
});

type ServerSettings = z.infer<typeof serverSettingsSchema>;

export type LogFormat = ServerSettings['LOG_FORMAT'];

type ServerSetup = ServerSettings['SERVER_SETUP'];

interface LogConfig {
  level: ServerSettings['LOG_LEVEL'];
  format: LogFormat;
}

interface DatabaseConfig {
  appUser: string;
  appUrl: string;
  authUrl: string;
}

export interface SentryConfig {
  dsn: string;
  release: string;
}

export interface RateLimitConfig {
  windowMilliseconds: number;
  requestsPerWindow: number;
}

interface AuthenticationConfig {
  secret: string;
  baseUrl: string;
  signUpsPerHour: number;
}

export interface ServerConfig {
  version: string;
  port: number;
  serverSetup: ServerSetup;
  webDirectory: string | undefined;
  backupDirectory: string | undefined;
  log: LogConfig;
  database: DatabaseConfig;
  authentication: AuthenticationConfig;
  sentry: SentryConfig;
  rateLimit: RateLimitConfig;
}

export function parseConfig(env: NodeJS.ProcessEnv): ServerConfig {
  const settings = parseSettings(serverSettingsSchema, env);
  return toServerConfig(settings);
}

function toServerConfig(settings: ServerSettings): ServerConfig {
  return {
    version: rootPackage.version,
    port: settings.PORT,
    serverSetup: settings.SERVER_SETUP,
    webDirectory: toWebDirectory(settings.WEB_DIRECTORY),
    backupDirectory: toBackupDirectory(settings.BACKUP_DIRECTORY),
    log: { level: settings.LOG_LEVEL, format: settings.LOG_FORMAT },
    database: toDatabaseConfig(settings),
    authentication: toAuthenticationConfig(settings),
    sentry: { dsn: settings.SENTRY_DSN, release: `run-my-day@${rootPackage.version}` },
    rateLimit: {
      windowMilliseconds: RATE_LIMIT_WINDOW_MILLISECONDS,
      requestsPerWindow: RATE_LIMIT_REQUESTS_PER_WINDOW,
    },
  };
}

function toAuthenticationConfig(settings: ServerSettings): AuthenticationConfig {
  return {
    secret: settings.BETTER_AUTH_SECRET,
    baseUrl: settings.BETTER_AUTH_URL,
    signUpsPerHour: settings.AUTHENTICATION_SIGN_UPS_PER_HOUR,
  };
}

function toDatabaseConfig(settings: ServerSettings): DatabaseConfig {
  const appLogin = { user: settings.DATABASE_APP_USER, password: settings.DATABASE_APP_PASSWORD };
  const authLogin = {
    user: settings.DATABASE_AUTH_USER,
    password: settings.DATABASE_AUTH_PASSWORD,
  };
  const appConnection = toDatabaseConnection(settings, appLogin);
  const authConnection = toDatabaseConnection(settings, authLogin);

  return {
    appUser: settings.DATABASE_APP_USER,
    appUrl: createDatabaseUrl(appConnection),
    authUrl: createDatabaseUrl(authConnection),
  };
}

/* eslint-disable local/no-empty-returns -- an unset optional setting is a real state */
function toWebDirectory(webDirectory: string): string | undefined {
  if (webDirectory === '') {
    return undefined;
  }

  return resolve(SERVER_DIRECTORY, webDirectory);
}

function toBackupDirectory(backupDirectory: string): string | undefined {
  if (backupDirectory === '') {
    return undefined;
  }

  return backupDirectory;
}
/* eslint-enable local/no-empty-returns */
