import type { ChildProcess } from 'node:child_process';
import { once } from 'node:events';

import { onTestFinished, vi } from 'vitest';

import type { DatabaseTestSettings } from './database/database-test-settings';
import {
  checkServerHealth,
  createServerEnv,
  findFreeServerAddress,
  startServerChild,
  stopServerChild,
} from './server-child';

const READY_TIMEOUT_MILLISECONDS = 15_000;
const READY_POLL_MILLISECONDS = 100;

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
  const serverAddress = await findFreeServerAddress();
  const { baseUrl } = serverAddress;
  const env = createServerEnv(databaseSettings, serverAddress);
  const child = startServerChild(env, ['ignore', 'ignore', 'inherit']);
  await waitForHealth(baseUrl);
  return { child, baseUrl };
}

export async function runServerProcessWithoutSetting(
  databaseSettings: DatabaseTestSettings,
  settingName: string
): Promise<ServerExit> {
  const serverAddress = await findFreeServerAddress();
  const env = createServerEnv(databaseSettings, serverAddress);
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
  await stopServerChild(child);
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

async function waitForHealth(baseUrl: string): Promise<void> {
  const timing = { timeout: READY_TIMEOUT_MILLISECONDS, interval: READY_POLL_MILLISECONDS };
  await vi.waitFor(() => checkServerHealth(baseUrl), timing);
}
