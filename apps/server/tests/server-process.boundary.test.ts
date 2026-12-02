import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

import rootPackage from '../../../package.json' with { type: 'json' };
import {
  runServerProcessWithoutSetting,
  type ServerProcess,
  startServerProcess,
  stopServerProcess,
} from './_fixtures/server-process';

const SERVER_START_TIMEOUT_MILLISECONDS = 20_000;
const SECONDS_PER_DAY = 86_400;
const SESSION_LIFETIME_DAYS = 365;

let serverProcess: ServerProcess;

beforeAll(async () => {
  const databaseSettings = inject('databaseSettings');
  serverProcess = await startServerProcess(databaseSettings);
}, SERVER_START_TIMEOUT_MILLISECONDS);

afterAll(() => stopServerProcess(serverProcess));

function sendSignUp(baseUrl: string) {
  const signUp = { name: 'Ada', email: 'ada@example.com', password: 'a-long-test-password' };
  const body = JSON.stringify(signUp);
  const headers = { 'Content-Type': 'application/json', Origin: baseUrl };
  return fetch(`${baseUrl}/api/auth/sign-up/email`, { method: 'POST', headers, body });
}

describe('when the server process starts with settings only from environment variables', () => {
  it('answers the health check', async () => {
    const response = await fetch(`${serverProcess.baseUrl}/api/health`);
    const body = await response.json();
    expect(body).toEqual({ status: 'ok', version: rootPackage.version });
  });

  it('sets a 365-day sign-in cookie', async () => {
    const response = await sendSignUp(serverProcess.baseUrl);
    const cookie = response.headers.get('set-cookie');
    const maxAge = SECONDS_PER_DAY * SESSION_LIFETIME_DAYS;
    expect(cookie).toContain(`Max-Age=${maxAge};`);
  });
});

describe('when the server process starts without BETTER_AUTH_SECRET', () => {
  it('stops with a Varlock report', async () => {
    const databaseSettings = inject('databaseSettings');
    const serverExit = await runServerProcessWithoutSetting(databaseSettings, 'BETTER_AUTH_SECRET');
    const varlockReport = /Configuration is currently invalid[\s\S]*BETTER_AUTH_SECRET/;
    expect(serverExit).toEqual({ exitCode: 1, output: expect.stringMatching(varlockReport) });
  });
});
