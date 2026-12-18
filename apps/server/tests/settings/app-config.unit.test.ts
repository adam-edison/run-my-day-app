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
        LOG_FORMAT: 'json',
        LOG_LEVEL: 'info',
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
        LOG_FORMAT: 'json',
        LOG_LEVEL: 'info',
        SENTRY_DSN: 'https://key@sentry.example.com/1',
      });

      expect(config.sentry.dsn).toBe('https://key@sentry.example.com/1');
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
        LOG_FORMAT: 'json',
        LOG_LEVEL: 'info',
        SENTRY_DSN: '',
      });

      expect(config.sentry.dsn).toBeUndefined();
    });
  });

  describe('with a Tailscale host and HTTPS port', () => {
    it('trusts the Tailscale address of the share', () => {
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
        LOG_FORMAT: 'json',
        LOG_LEVEL: 'info',
        TAILSCALE_HOST: 'my-machine.my-tailnet.ts.net',
        TAILSCALE_HTTPS_PORT: 4143,
      });

      expect(config.authentication.trustedOrigins).toEqual([
        'https://my-machine.my-tailnet.ts.net:4143',
      ]);
    });
  });

  describe('with a Tailscale share on HTTPS port 443', () => {
    it('trusts the Tailscale address without a port, as a browser sends it', () => {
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
        LOG_FORMAT: 'json',
        LOG_LEVEL: 'info',
        TAILSCALE_HOST: 'my-machine.my-tailnet.ts.net',
        TAILSCALE_HTTPS_PORT: 443,
      });

      expect(config.authentication.trustedOrigins).toEqual([
        'https://my-machine.my-tailnet.ts.net',
      ]);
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
        LOG_FORMAT: 'json',
        LOG_LEVEL: 'info',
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
