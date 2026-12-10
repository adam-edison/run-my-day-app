import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import rootPackage from '../../../../package.json' with { type: 'json' };
import {
  runServerProcessWithoutSetting,
  startServerProcess,
  stopServerProcess,
} from '../_fixtures/server-process';
import type { ServerProcess } from '../_fixtures/server-process.domain';

const SERVER_START_TIMEOUT_MILLISECONDS = 20_000;

let serverProcess: ServerProcess;

beforeAll(async () => {
  serverProcess = await startServerProcess();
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
      const serverExit = await runServerProcessWithoutSetting('LOG_LEVEL');
      const varlockReport = /Configuration is currently invalid[\s\S]*LOG_LEVEL/;
      expect(serverExit).toEqual({ exitCode: 1, output: expect.stringMatching(varlockReport) });
    });
  });
});
