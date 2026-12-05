import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import rootPackage from '../../../package.json' with { type: 'json' };
import { parseConfig, type ServerConfig } from '../src/config';
import { REQUIRED_ENV } from './_fixtures/server-config';

const serverDirectory = resolve(import.meta.dirname, '..');

const expectedConfig: ServerConfig = {
  version: rootPackage.version,
  port: 3100,
  serverSetup: 'one-user',
  webDirectory: undefined,
  backupDirectory: undefined,
  log: { level: 'info', format: 'json' },
  database: {
    appUser: 'run_my_day_app',
    appUrl: 'postgres://run_my_day_app:app-password@localhost:5512/run_my_day',
    authUrl: 'postgres://run_my_day_auth:auth-password@localhost:5512/run_my_day',
  },
  authentication: {
    secret: 'test-secret-with-at-least-32-characters',
    baseUrl: 'http://localhost:3100',
    signUpsPerHour: 10,
  },
  sentry: { dsn: '', release: `run-my-day@${rootPackage.version}` },
  rateLimit: { windowMilliseconds: 60_000, requestsPerWindow: 120 },
};

describe('with only the required settings', () => {
  it('builds the server config', () => {
    const config = parseConfig(REQUIRED_ENV);
    expect(config).toEqual(expectedConfig);
  });
});

describe('with the many-user server setup', () => {
  it('reads the many-user setup', () => {
    const config = parseConfig({ ...REQUIRED_ENV, SERVER_SETUP: 'many-user' });
    expect(config.serverSetup).toBe('many-user');
  });
});

describe('without the server setup', () => {
  it('reports the missing server setup', () => {
    const { SERVER_SETUP: _serverSetup, ...settingsWithoutSetup } = REQUIRED_ENV;
    const parseWithoutSetup = () => parseConfig(settingsWithoutSetup);
    expect(parseWithoutSetup).toThrow(/Invalid server settings:[\s\S]*SERVER_SETUP/);
  });
});

describe('with an unknown server setup', () => {
  it('reports the unknown server setup', () => {
    const parseUnknownSetup = () => parseConfig({ ...REQUIRED_ENV, SERVER_SETUP: 'two-user' });
    expect(parseUnknownSetup).toThrow(/Invalid server settings:[\s\S]*SERVER_SETUP/);
  });
});

describe('with a relative web build folder', () => {
  it('resolves the folder from apps/server', () => {
    const config = parseConfig({ ...REQUIRED_ENV, WEB_DIRECTORY: '../app/dist' });
    const expectedFolder = resolve(serverDirectory, '../app/dist');
    expect(config.webDirectory).toBe(expectedFolder);
  });
});

describe('with a blank web build folder', () => {
  it('does not set a web build folder', () => {
    const config = parseConfig({ ...REQUIRED_ENV, WEB_DIRECTORY: '' });
    expect(config.webDirectory).toBeUndefined();
  });
});

describe('with a backup folder', () => {
  it('reads the backup folder', () => {
    const config = parseConfig({ ...REQUIRED_ENV, BACKUP_DIRECTORY: '/backups' });
    expect(config.backupDirectory).toBe('/backups');
  });
});

describe('with a blank backup folder', () => {
  it('does not set a backup folder', () => {
    const config = parseConfig({ ...REQUIRED_ENV, BACKUP_DIRECTORY: '' });
    expect(config.backupDirectory).toBeUndefined();
  });
});

describe('with a Sentry DSN', () => {
  it('reads the Sentry DSN', () => {
    const config = parseConfig({ ...REQUIRED_ENV, SENTRY_DSN: 'https://public@example.com/1' });
    expect(config.sentry.dsn).toBe('https://public@example.com/1');
  });
});

describe('when a database password has URL characters', () => {
  it('keeps the password in the URL', () => {
    const config = parseConfig({ ...REQUIRED_ENV, DATABASE_APP_PASSWORD: 'p@ss/word' });
    const url = new URL(config.database.appUrl);
    const password = decodeURIComponent(url.password);
    expect(password).toBe('p@ss/word');
  });
});

describe('without any setting', () => {
  it('reports every missing setting at once', () => {
    const parseEmptySettings = () => parseConfig({});
    expect(parseEmptySettings).toThrow(
      /Invalid server settings:[\s\S]*DATABASE_HOST[\s\S]*DATABASE_PORT[\s\S]*DATABASE_NAME[\s\S]*DATABASE_APP_USER[\s\S]*DATABASE_AUTH_USER[\s\S]*PORT[\s\S]*DATABASE_APP_PASSWORD[\s\S]*DATABASE_AUTH_PASSWORD[\s\S]*BETTER_AUTH_SECRET[\s\S]*LOG_FORMAT[\s\S]*LOG_LEVEL/
    );
  });
});

describe('with invalid setting values', () => {
  it('reports each invalid setting', () => {
    const parseInvalidSettings = () =>
      parseConfig({
        ...REQUIRED_ENV,
        PORT: 'eighty',
        BETTER_AUTH_SECRET: 'short',
        LOG_LEVEL: 'loud',
        SENTRY_DSN: 'not a url',
      });
    expect(parseInvalidSettings).toThrow(
      /PORT[\s\S]*BETTER_AUTH_SECRET[\s\S]*LOG_LEVEL[\s\S]*SENTRY_DSN/
    );
  });
});
