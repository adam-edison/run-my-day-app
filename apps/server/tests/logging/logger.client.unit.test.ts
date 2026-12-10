import { describe, expect, it } from 'vitest';

import {
  createLoggerClient,
  listLoggerClientMethods,
  readLogEntries,
  readSchemaLogLevels,
} from '../_fixtures/logging/logger-client-output';
import { TEST_CONFIG } from '../_fixtures/server-config';

describe('LoggerClient', () => {
  describe('when the schema lists the log levels', () => {
    it('has one LoggerClient method per level', () => {
      const schemaLevels = readSchemaLogLevels();
      const methods = listLoggerClientMethods();
      expect(new Set(methods)).toEqual(new Set(schemaLevels));
    });
  });

  describe('when a log line has secret fields', () => {
    it('removes every secret value', () => {
      const [loggerClient, logDestination] = createLoggerClient(TEST_CONFIG);
      loggerClient.info('Signed in', {
        password: 'secret-password',
        token: 'secret-token',
        account: {
          accessToken: 'secret-access',
          refreshToken: 'secret-refresh',
          idToken: 'secret-id',
        },
        session: { sessionToken: 'secret-session' },
        request: {
          headers: { authorization: 'Bearer secret-bearer', cookie: 'session=secret-cookie' },
        },
        response: { headers: { 'set-cookie': 'session=secret-set-cookie' } },
      });
      const output = logDestination.lines.join('');
      const lineCount = logDestination.lines.length;
      expect({ lineCount, hasSecret: output.includes('secret-') }).toEqual({
        lineCount: 1,
        hasSecret: false,
      });
    });
  });

  describe('when a log line has details', () => {
    it('writes each detail in the line', () => {
      const [loggerClient, logDestination] = createLoggerClient(TEST_CONFIG);
      loggerClient.info('Answered a request', { statusCode: 200 });
      const entries = readLogEntries(logDestination);
      expect(entries).toEqual([
        expect.objectContaining({ level: 30, msg: 'Answered a request', statusCode: 200 }),
      ]);
    });
  });

  describe('with the warn level', () => {
    it('leaves out the info lines', () => {
      const [loggerClient, logDestination] = createLoggerClient({
        ...TEST_CONFIG,
        log: { level: 'warn', format: 'json' },
      });
      loggerClient.info('Started');
      loggerClient.warn('Slow start');
      const entries = readLogEntries(logDestination);
      expect(entries).toEqual([expect.objectContaining({ level: 40, msg: 'Slow start' })]);
    });
  });

  describe('when an error is logged', () => {
    it('writes the error class without its text', () => {
      const [loggerClient, logDestination] = createLoggerClient(TEST_CONFIG);
      loggerClient.error(new TypeError('secret detail'), 'Request failed');
      const entries = readLogEntries(logDestination);
      expect(entries).toEqual([
        expect.objectContaining({
          level: 50,
          msg: 'Request failed',
          error: {
            type: 'TypeError',
            summary: 'TypeError',
            stack: expect.not.stringContaining('secret detail'),
          },
        }),
      ]);
    });
  });
});
