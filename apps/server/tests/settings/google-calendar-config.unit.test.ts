import { describe, expect, it } from 'vitest';

import type { AppSettings } from '../../src/app-config.domain';
import { toAppConfig } from '../../src/app.config';

describe('Google Calendar config', () => {
  describe('without the Google Calendar settings', () => {
    it("names each missing setting and keeps Google's addresses", () => {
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
        IMAGE_STORAGE_ENDPOINT: 'http://localhost:5610',
        IMAGE_STORAGE_REGION: 'garage',
        IMAGE_STORAGE_BUCKET: 'run-my-day-images',
        IMAGE_STORAGE_ACCESS_KEY_ID: 'GK0123456789abcdef01234567',
        IMAGE_STORAGE_SECRET_ACCESS_KEY: 'image-storage-secret',
        LOG_FORMAT: 'json',
        LOG_LEVEL: 'info',
      });

      expect(config.googleCalendar).toEqual({
        credentials: null,
        missingSettings: [
          'GOOGLE_CLIENT_ID',
          'GOOGLE_CLIENT_SECRET',
          'CALENDAR_TOKEN_ENCRYPTION_KEY',
        ],
        redirectUri: 'http://localhost:3100/api/calendar/google/callback',
        notificationsAddress: null,
        endpoints: {
          authorization: 'https://accounts.google.com/o/oauth2/v2/auth',
          token: 'https://oauth2.googleapis.com/token',
          revoke: 'https://oauth2.googleapis.com/revoke',
          calendar: 'https://www.googleapis.com/calendar/v3',
        },
        checkIntervalMilliseconds: 300_000,
      });
    });
  });

  describe('with every Google Calendar setting', () => {
    it('reads the client and the 32-byte token key', () => {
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
        BETTER_AUTH_URL: 'https://run-my-day.example.com',
        AUTHENTICATION_SIGN_UPS_PER_HOUR: 10,
        CALENDAR_CHECK_MINUTES: 5,
        IMAGE_STORAGE_ENDPOINT: 'http://localhost:5610',
        IMAGE_STORAGE_REGION: 'garage',
        IMAGE_STORAGE_BUCKET: 'run-my-day-images',
        IMAGE_STORAGE_ACCESS_KEY_ID: 'GK0123456789abcdef01234567',
        IMAGE_STORAGE_SECRET_ACCESS_KEY: 'image-storage-secret',
        LOG_FORMAT: 'json',
        LOG_LEVEL: 'info',
        GOOGLE_CLIENT_ID: 'client-id.apps.googleusercontent.com',
        GOOGLE_CLIENT_SECRET: 'client-secret',
        CALENDAR_TOKEN_ENCRYPTION_KEY: 'BwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwc=',
      });

      expect(config.googleCalendar).toMatchObject({
        credentials: {
          clientId: 'client-id.apps.googleusercontent.com',
          clientSecret: 'client-secret',
          tokenEncryptionKey: Buffer.alloc(32, 7),
        },
        missingSettings: [],
        redirectUri: 'https://run-my-day.example.com/api/calendar/google/callback',
      });
    });
  });

  describe('with a token key that is not 32 bytes', () => {
    it('refuses to start and says how to create a key', () => {
      const settings: AppSettings = {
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
        IMAGE_STORAGE_ENDPOINT: 'http://localhost:5610',
        IMAGE_STORAGE_REGION: 'garage',
        IMAGE_STORAGE_BUCKET: 'run-my-day-images',
        IMAGE_STORAGE_ACCESS_KEY_ID: 'GK0123456789abcdef01234567',
        IMAGE_STORAGE_SECRET_ACCESS_KEY: 'image-storage-secret',
        LOG_FORMAT: 'json',
        LOG_LEVEL: 'info',
        GOOGLE_CLIENT_ID: 'client-id.apps.googleusercontent.com',
        GOOGLE_CLIENT_SECRET: 'client-secret',
        CALENDAR_TOKEN_ENCRYPTION_KEY: 'c2hvcnQta2V5',
      };

      expect(() => toAppConfig(settings)).toThrow(
        'CALENDAR_TOKEN_ENCRYPTION_KEY must be 32 bytes in base64. ' +
          'Create a key with openssl rand -base64 32.'
      );
    });
  });
});
