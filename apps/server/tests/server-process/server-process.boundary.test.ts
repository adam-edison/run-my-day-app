import { describe, expect, inject, it, vi } from 'vitest';

import rootPackage from '../../../../package.json' with { type: 'json' };
import {
  runServerProcessWithoutSetting,
  runServerProcessWithSettings,
  startServerProcess,
} from '../_fixtures/server-process';
import { findFreeServerAddress } from '../_fixtures/server-child';

describe('server process', () => {
  describe('when the server process starts with the settings from environment variables', () => {
    it('reports ok and the version on the health route', async () => {
      const { baseUrl } = await startServerProcess(inject('databaseSettings'));
      const response = await fetch(new URL('/api/health', baseUrl));
      const body = await response.json();

      expect(body).toEqual({ status: 'ok', version: rootPackage.version });
    }, 20_000);

    it('logs the web address to open once it is listening', async () => {
      const { baseUrl, readOutput } = await startServerProcess(inject('databaseSettings'));
      const listeningReport = `"webAddress":"${baseUrl}","msg":"Run My Day server listening"`;

      await vi.waitFor(() => expect(readOutput()).toContain(listeningReport));
    }, 20_000);
  });

  describe('when the server process starts without LOG_LEVEL', () => {
    it('exits 1 and reports the missing setting', async () => {
      const databaseSettings = inject('databaseSettings');
      const serverExit = await runServerProcessWithoutSetting(databaseSettings, 'LOG_LEVEL');
      const varlockReport = /Configuration is currently invalid[\s\S]*LOG_LEVEL/;

      expect(serverExit).toEqual({ exitCode: 1, output: expect.stringMatching(varlockReport) });
    });
  });

  describe('when the server process signs in to the database as the owner role', () => {
    it('exits 1 and reports the wrong role', async () => {
      const databaseSettings = inject('databaseSettings');
      const serverExit = await runServerProcessWithSettings(databaseSettings, {
        DATABASE_APP_USER: databaseSettings.DATABASE_OWNER_USER,
        DATABASE_APP_PASSWORD: databaseSettings.DATABASE_OWNER_PASSWORD,
      });
      const roleReport = /DatabaseRoleError[\s\S]*Set DATABASE_APP_USER and DATABASE_APP_PASSWORD/;

      expect(serverExit).toEqual({ exitCode: 1, output: expect.stringMatching(roleReport) });
    });
  });

  describe('when the server process cannot reach the database', () => {
    it('exits 1 and reports how to start the database', async () => {
      const databaseSettings = inject('databaseSettings');
      const { port: closedPort } = await findFreeServerAddress();
      const serverExit = await runServerProcessWithSettings(databaseSettings, {
        DATABASE_PORT: String(closedPort),
      });
      const databaseReport = /DrizzleQueryError[\s\S]*Start the database with npm run db:start/;

      expect(serverExit).toEqual({ exitCode: 1, output: expect.stringMatching(databaseReport) });
    });
  });
});
