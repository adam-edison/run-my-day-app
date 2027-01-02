import { describe, expect, it } from 'vitest';

import rootPackage from '../../../../package.json' with { type: 'json' };
import { toAppConfig, toMigrationUrl } from '../../src/app.config';

describe('app config', () => {
  describe('with the server settings', () => {
    it('builds the server config', () => {
      const config = toAppConfig({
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
      });

      expect(config).toEqual({
        version: rootPackage.version,
        port: 3100,
        log: { level: 'info', format: 'json' },
        sentry: { dsn: undefined, release: `run-my-day@${rootPackage.version}` },
        rateLimit: { windowMilliseconds: 60_000, requestsPerWindow: 120 },
        database: {
          appUser: 'run_my_day_app',
          appUrl: 'postgres://run_my_day_app:app-password@localhost:5512/run_my_day',
          authUrl: 'postgres://run_my_day_auth:auth-password@localhost:5512/run_my_day',
          timeoutMilliseconds: 30_000,
        },
        authentication: {
          secret: 'test-secret-with-at-least-32-characters',
          baseUrl: 'http://localhost:3100',
          trustedOrigins: [],
          signUpsPerHour: 10,
          isInvitationCodeRequired: false,
        },
        imageStorage: {
          endpoint: 'http://localhost:5610',
          region: 'garage',
          bucket: 'run-my-day-images',
          accessKeyId: 'GK0123456789abcdef01234567',
          secretAccessKey: 'image-storage-secret',
        },
        googleCalendar: expect.objectContaining({ credentials: null }),
        webDirectory: undefined,
      });
    });
  });

  describe('with a Sentry DSN', () => {
    it('includes the DSN in the Sentry configuration', () => {
      const config = toAppConfig({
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
        SENTRY_DSN: 'https://key@sentry.example.com/1',
      });

      expect(config.sentry.dsn).toBe('https://key@sentry.example.com/1');
    });
  });

  describe('with required invitation codes', () => {
    it('requires an invitation code', () => {
      const config = toAppConfig({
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
        INVITATION_CODE_REQUIRED: true,
      });

      expect(config.authentication.isInvitationCodeRequired).toBe(true);
    });
  });

  describe('when the Sentry DSN is empty', () => {
    it('treats the DSN as not set', () => {
      const config = toAppConfig({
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
        SENTRY_DSN: '',
      });

      expect(config.sentry.dsn).toBeUndefined();
    });
  });

  describe('when the app password has characters with a special meaning in URLs', () => {
    it('keeps the password in the database address', () => {
      const config = toAppConfig({
        PORT: 3100,
        DATABASE_HOST: 'localhost',
        DATABASE_PORT: 5512,
        DATABASE_NAME: 'run_my_day',
        DATABASE_APP_USER: 'run_my_day_app',
        DATABASE_APP_PASSWORD: 'p@ss/word',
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
      });
      const url = new URL(config.database.appUrl);
      const password = decodeURIComponent(url.password);

      expect(password).toBe('p@ss/word');
    });
  });

  describe('with the owner settings', () => {
    it('builds the migration address for the owner role with the app and auth role settings', () => {
      const migrationUrl = toMigrationUrl({
        DATABASE_HOST: 'localhost',
        DATABASE_PORT: 5512,
        DATABASE_NAME: 'run_my_day',
        DATABASE_OWNER_USER: 'run_my_day_owner',
        DATABASE_OWNER_PASSWORD: 'owner-password',
        DATABASE_APP_USER: 'run_my_day_app',
        DATABASE_AUTH_USER: 'run_my_day_auth',
      });

      expect(migrationUrl).toBe(
        'postgres://run_my_day_owner:owner-password@localhost:5512/run_my_day?' +
          'options=-c+migration.app_role%3Drun_my_day_app' +
          '+-c+migration.auth_role%3Drun_my_day_auth'
      );
    });
  });
});
