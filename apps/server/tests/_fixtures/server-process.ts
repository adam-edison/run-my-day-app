import assert from 'node:assert/strict';
import { type ChildProcess, spawn, type StdioOptions } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { resolve } from 'node:path';

import { onTestFinished, vi } from 'vitest';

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

export interface ServerExit {
  exitCode: number | null;
  output: string;
}

export async function startServerProcess(
  databaseSettings: DatabaseTestSettings
): Promise<ServerProcess> {
  const port = await findFreePort();
  const baseUrl = `http://localhost:${port}`;
  const env = createServerEnv({ databaseSettings, port, baseUrl });
  const child = startServerChild(env, ['ignore', 'ignore', 'inherit']);
  await waitForHealth(baseUrl);
  return { child, baseUrl };
}

export async function runServerProcessWithoutSetting(
  databaseSettings: DatabaseTestSettings,
  settingName: string
): Promise<ServerExit> {
  const port = await findFreePort();
  const baseUrl = `http://localhost:${port}`;
  const env = createServerEnv({ databaseSettings, port, baseUrl });
  const envEntries = Object.entries(env).filter(([name]) => name !== settingName);
  const envWithoutSetting = Object.fromEntries(envEntries);
  const child = startServerChild(envWithoutSetting, ['ignore', 'pipe', 'pipe']);
  const stopChild = (): void => {
    child.kill('SIGTERM');
  };
  onTestFinished(stopChild);
  return readServerExit(child);
}

export async function stopServerProcess({ child }: ServerProcess): Promise<void> {
  const exit = once(child, 'exit');
  child.kill('SIGTERM');
  await exit;
}

function startServerChild(env: NodeJS.ProcessEnv, stdio: StdioOptions): ChildProcess {
  const serverArgs = ['--import', './src/instrument.ts', 'src/main.ts'];
  return spawn(TSX_PATH, serverArgs, { cwd: SERVER_FOLDER, env, stdio });
}

async function readServerExit(child: ChildProcess): Promise<ServerExit> {
  const outputChunks: string[] = [];
  const addOutputChunk = (chunk: Buffer): void => {
    const text = chunk.toString();
    outputChunks.push(text);
  };
  child.stdout?.on('data', addOutputChunk);
  child.stderr?.on('data', addOutputChunk);
  const [exitCode] = await once(child, 'exit');
  const output = outputChunks.join('');
  return { exitCode, output };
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
