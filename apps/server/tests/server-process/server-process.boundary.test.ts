import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

import rootPackage from '../../../../package.json' with { type: 'json' };
import {
  runServerProcessWithoutSetting,
  runServerProcessWithSettings,
  startServerProcess,
  stopServerProcess,
} from '../_fixtures/server-process';
import { findFreeServerAddress } from '../_fixtures/server-child';
import type { ServerProcess } from '../_fixtures/server-process.domain';

const SERVER_START_TIMEOUT_MILLISECONDS = 20_000;

let serverProcess: ServerProcess;

beforeAll(async () => {
  const databaseSettings = inject('databaseSettings');
  serverProcess = await startServerProcess(databaseSettings);
}, SERVER_START_TIMEOUT_MILLISECONDS);

afterAll(() => stopServerProcess(serverProcess));

describe('server process', () => {
  describe('when the server process starts with the settings from environment variables', () => {
    it('reports ok and the version on the health route', async () => {
      const response = await fetch(`${serverProcess.baseUrl}/api/health`);
      const body = await response.json();
      expect(body).toEqual({ status: 'ok', version: rootPackage.version });
    });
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
