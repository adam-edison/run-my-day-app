import type { AppConfig, AppSettings, GoogleCalendarConfig } from '../../src/app-config.domain';
import { toAppConfig, toMigrationUrl } from '../../src/app.config';
import type { DatabaseTestSettings } from './database/database.domain';
import type { ImageStorageTestSettings } from './image-storage/image-storage.domain';

const SERVER_SETTINGS: AppSettings = {
  PORT: 3100,
  DATABASE_HOST: 'localhost',
  DATABASE_PORT: 5512,
  DATABASE_NAME: 'run_my_day',
  DATABASE_APP_USER: 'run_my_day_app',
  DATABASE_APP_PASSWORD: 'app-password',
  DATABASE_AUTH_USER: 'run_my_day_auth',
  DATABASE_AUTH_PASSWORD: 'auth-password',
  BETTER_AUTH_SECRET: 'test-secret-with-at-least-32-characters',
  BETTER_AUTH_URL: 'http://localhost:3100',
  AUTHENTICATION_SIGN_UPS_PER_HOUR: 10,
  CALENDAR_CHECK_MINUTES: 5,
  LOG_FORMAT: 'json',
  LOG_LEVEL: 'info',
  IMAGE_STORAGE_ENDPOINT: 'http://localhost:5610',
  IMAGE_STORAGE_REGION: 'garage',
  IMAGE_STORAGE_BUCKET: 'run-my-day-images',
  IMAGE_STORAGE_ACCESS_KEY_ID: 'GK0123456789abcdef01234567',
  IMAGE_STORAGE_SECRET_ACCESS_KEY: 'image-storage-secret',
};

export const TEST_CONFIG: AppConfig = { ...toAppConfig(SERVER_SETTINGS), port: 0 };

export function toDatabaseTestConfig(
  databaseSettings: DatabaseTestSettings,
  imageStorageSettings: Partial<ImageStorageTestSettings> = {}
): AppConfig {
  const settings = { ...SERVER_SETTINGS, ...databaseSettings, ...imageStorageSettings };
  return { ...toAppConfig(settings), port: 0 };
}

export function toOwnerTestConfig(databaseSettings: DatabaseTestSettings): AppConfig {
  const config = toDatabaseTestConfig(databaseSettings);
  const ownerUrl = toMigrationUrl(databaseSettings);
  return { ...config, database: { ...config.database, appUrl: ownerUrl } };
}

export function toGoogleCalendarTestConfig(
  googleSettings: Partial<AppSettings>
): GoogleCalendarConfig {
  return toAppConfig({ ...SERVER_SETTINGS, ...googleSettings }).googleCalendar;
}
