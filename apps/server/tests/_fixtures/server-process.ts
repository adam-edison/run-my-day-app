import assert from 'node:assert/strict';
import { type ChildProcess, spawn, type StdioOptions } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { resolve } from 'node:path';

import { vi } from 'vitest';

import type { DatabaseTestSettings } from './database/test-postgres';

const SERVER_FOLDER = resolve(import.meta.dirname, '../..');
const TSX_PATH = resolve(SERVER_FOLDER, '../../node_modules/.bin/tsx');
const READY_TIMEOUT_MILLISECONDS = 15_000;
const READY_POLL_MILLISECONDS = 100;
const SECRET_LENGTH_BYTES = 32;

export interface ServerProcess {
  child: ChildProcess;
  baseUrl: string;
}

export async function startServerProcess(
  databaseSettings: DatabaseTestSettings
): Promise<ServerProcess> {
  const port = await findFreePort();
  const baseUrl = `http://localhost:${port}`;
  const env = createServerEnv({ databaseSettings, port, baseUrl });
  const serverArgs = ['--import', './src/instrument.ts', 'src/main.ts'];
  const stdio: StdioOptions = ['ignore', 'ignore', 'inherit'];
  const child = spawn(TSX_PATH, serverArgs, { cwd: SERVER_FOLDER, env, stdio });
  await waitForHealth(baseUrl);
  return { child, baseUrl };
}

export async function stopServerProcess({ child }: ServerProcess): Promise<void> {
  const exit = once(child, 'exit');
  child.kill('SIGTERM');
  await exit;
}

interface ServerEnvInput {
  databaseSettings: DatabaseTestSettings;
  port: number;
  baseUrl: string;
}

function createServerEnv({ databaseSettings, port, baseUrl }: ServerEnvInput): NodeJS.ProcessEnv {
  const secret = randomBytes(SECRET_LENGTH_BYTES).toString('base64');

  return {
    PATH: process.env.PATH,
    ...databaseSettings,
    PORT: String(port),
    BETTER_AUTH_URL: baseUrl,
    BETTER_AUTH_SECRET: secret,
    AUTHENTICATION_SIGN_UPS_PER_HOUR: '10',
    LOG_FORMAT: 'json',
    LOG_LEVEL: 'silent',
  };
}

async function findFreePort(): Promise<number> {
  const server = createServer();
  server.listen(0);
  await once(server, 'listening');
  const address = server.address();
  server.close();
  assert(typeof address === 'object');
  assert(address !== null);
  return address.port;
}

async function waitForHealth(baseUrl: string): Promise<void> {
  const healthUrl = `${baseUrl}/api/health`;

  const checkHealthAnswer = async (): Promise<void> => {
    const response = await fetch(healthUrl);
    assert(response.ok);
  };

  const timing = { timeout: READY_TIMEOUT_MILLISECONDS, interval: READY_POLL_MILLISECONDS };
  await vi.waitFor(checkHealthAnswer, timing);
}
