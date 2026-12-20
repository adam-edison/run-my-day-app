import assert from 'node:assert/strict';
import { type ChildProcess, spawn, type StdioOptions } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { resolve } from 'node:path';

import type { DatabaseTestSettings } from './database/database.domain';
import type { ImageStorageTestSettings } from './image-storage/image-storage.domain';
import type { ServerAddress } from './server-process.domain';

const SERVER_FOLDER = resolve(import.meta.dirname, '../..');
const TSX_PATH = resolve(SERVER_FOLDER, '../../node_modules/.bin/tsx');

export function startServerChild(
  env: NodeJS.ProcessEnv,
  stdio: StdioOptions,
  script = 'src/main.script.ts'
): ChildProcess {
  const serverArgs = ['--import', './src/instrument.script.ts', script];
  return spawn(TSX_PATH, serverArgs, { cwd: SERVER_FOLDER, env, stdio });
}

export function createServerEnv(
  databaseSettings: DatabaseTestSettings,
  imageStorageSettings: ImageStorageTestSettings,
  { port, baseUrl }: ServerAddress
): NodeJS.ProcessEnv {
  return {
    PATH: process.env.PATH,
    ...databaseSettings,
    ...imageStorageSettings,
    DATABASE_PORT: String(databaseSettings.DATABASE_PORT),
    PORT: String(port),
    BETTER_AUTH_SECRET: 'test-secret-with-at-least-32-characters',
    BETTER_AUTH_URL: baseUrl,
    AUTHENTICATION_SIGN_UPS_PER_HOUR: '10',
    CALENDAR_CHECK_MINUTES: '5',
    LOG_FORMAT: 'json',
    LOG_LEVEL: 'info',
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
  const url = new URL('http://localhost');
  url.port = String(address.port);
  return { port: address.port, baseUrl: url.origin };
}

export async function checkServerHealth(baseUrl: string): Promise<void> {
  const response = await fetch(new URL('/api/health', baseUrl));
  assert(response.ok);
}
