import { describe, expect, it } from 'vitest';

import rootPackage from '../../../../package.json' with { type: 'json' };
import { toAppConfig } from '../../src/app.config';

describe('app config', () => {
  describe('with the server settings', () => {
    it('builds the server config', () => {
      const config = toAppConfig({ PORT: 3100, LOG_FORMAT: 'json', LOG_LEVEL: 'info' });
      expect(config).toEqual({
        version: rootPackage.version,
        port: 3100,
        log: { level: 'info', format: 'json' },
        sentry: { dsn: undefined, release: `run-my-day@${rootPackage.version}` },
        rateLimit: { windowMilliseconds: 60_000, requestsPerWindow: 120 },
      });
    });
  });

  describe('with a Sentry DSN', () => {
    it('sends the errors to that DSN', () => {
      const config = toAppConfig({
        PORT: 3100,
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
        LOG_FORMAT: 'json',
        LOG_LEVEL: 'info',
        SENTRY_DSN: '',
      });
      expect(config.sentry.dsn).toBeUndefined();
    });
  });
});
