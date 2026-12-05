import assert from 'node:assert/strict';
import { type ChildProcess, spawn, type StdioOptions } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { resolve } from 'node:path';

import type { DatabaseTestSettings } from './database/database-test-settings';

const SERVER_FOLDER = resolve(import.meta.dirname, '../..');
const TSX_PATH = resolve(SERVER_FOLDER, '../../node_modules/.bin/tsx');
const SECRET_LENGTH_BYTES = 32;

export interface ServerAddress {
  port: number;
  baseUrl: string;
}

export function startServerChild(env: NodeJS.ProcessEnv, stdio: StdioOptions): ChildProcess {
  const serverArgs = ['--import', './src/instrument.ts', 'src/main.ts'];
  return spawn(TSX_PATH, serverArgs, { cwd: SERVER_FOLDER, env, stdio });
}

export async function stopServerChild(child: ChildProcess): Promise<void> {
  const exit = once(child, 'exit');
  child.kill('SIGTERM');
  await exit;
}

export function createServerEnv(
  databaseSettings: DatabaseTestSettings,
  { port, baseUrl }: ServerAddress
): NodeJS.ProcessEnv {
  const secret = randomBytes(SECRET_LENGTH_BYTES).toString('base64');

  return {
    PATH: process.env.PATH,
    ...databaseSettings,
    PORT: String(port),
    SERVER_SETUP: 'one-user',
    BETTER_AUTH_URL: baseUrl,
    BETTER_AUTH_SECRET: secret,
    AUTHENTICATION_SIGN_UPS_PER_HOUR: '10',
    LOG_FORMAT: 'json',
    LOG_LEVEL: 'silent',
  };
}

export async function findFreeServerAddress(): Promise<ServerAddress> {
  const server = createServer();
  server.listen(0);
  await once(server, 'listening');
  const address = server.address();
  server.close();
  assert(typeof address === 'object');
  assert(address !== null);
  return { port: address.port, baseUrl: `http://localhost:${address.port}` };
}

export async function checkServerHealth(baseUrl: string): Promise<void> {
  const response = await fetch(`${baseUrl}/api/health`);
  assert(response.ok);
}
