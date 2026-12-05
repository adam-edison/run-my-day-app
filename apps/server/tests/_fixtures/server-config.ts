import { parseConfig, type ServerConfig } from '../../src/config';

export const REQUIRED_ENV = {
  PORT: '3100',
  SERVER_SETUP: 'one-user',
  DATABASE_HOST: 'localhost',
  DATABASE_PORT: '5512',
  DATABASE_NAME: 'run_my_day',
  DATABASE_APP_USER: 'run_my_day_app',
  DATABASE_APP_PASSWORD: 'app-password',
  DATABASE_AUTH_USER: 'run_my_day_auth',
  DATABASE_AUTH_PASSWORD: 'auth-password',
  BETTER_AUTH_SECRET: 'test-secret-with-at-least-32-characters',
  BETTER_AUTH_URL: 'http://localhost:3100',
  AUTHENTICATION_SIGN_UPS_PER_HOUR: '10',
  LOG_FORMAT: 'json',
  LOG_LEVEL: 'info',
};

export const TEST_ENV = { ...REQUIRED_ENV, LOG_LEVEL: 'silent' };

export const TEST_CONFIG: ServerConfig = { ...parseConfig(TEST_ENV), port: 0 };

export const INFO_LOG_CONFIG: ServerConfig = {
  ...TEST_CONFIG,
  log: { level: 'info', format: 'json' },
};
