import type { ChildProcess } from 'node:child_process';
import { once } from 'node:events';

import { onTestFinished, vi } from 'vitest';

import type { DatabaseTestSettings } from './database/database.domain';
import {
  checkServerHealth,
  createServerEnv,
  findFreeServerAddress,
  startServerChild,
} from './server-child';
import type { ServerExit, ServerProcess } from './server-process.domain';

const READY_TIMEOUT_MILLISECONDS = 15_000;
const READY_POLL_MILLISECONDS = 100;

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

export async function runServerProcessWithSettings(
  databaseSettings: DatabaseTestSettings,
  changedSettings: NodeJS.ProcessEnv
): Promise<ServerExit> {
  const serverAddress = await findFreeServerAddress();
  const env = createServerEnv(databaseSettings, serverAddress);
  return runServerUntilExit({ ...env, ...changedSettings });
}

export async function runServerProcessWithoutSetting(
  databaseSettings: DatabaseTestSettings,
  settingName: string
): Promise<ServerExit> {
  const serverAddress = await findFreeServerAddress();
  const env = createServerEnv(databaseSettings, serverAddress);
  const envEntries = Object.entries(env).filter(([name]) => name !== settingName);
  const envWithoutSetting = Object.fromEntries(envEntries);
  return runServerUntilExit(envWithoutSetting);
}

export async function stopServerProcess({ child }: ServerProcess): Promise<void> {
  const exit = once(child, 'exit');
  child.kill('SIGTERM');
  await exit;
}

function runServerUntilExit(env: NodeJS.ProcessEnv): Promise<ServerExit> {
  const child = startServerChild(env, ['ignore', 'pipe', 'pipe']);

  function stopChild(): void {
    child.kill('SIGTERM');
  }

  onTestFinished(stopChild);
  return readServerExit(child);
}

async function readServerExit(child: ChildProcess): Promise<ServerExit> {
  const outputChunks: string[] = [];

  function addOutputChunk(chunk: Buffer): void {
    const text = chunk.toString();
    outputChunks.push(text);
  }

  child.stdout?.on('data', addOutputChunk);
  child.stderr?.on('data', addOutputChunk);
  await once(child, 'exit');
  const { exitCode } = child;
  const output = outputChunks.join('');
  return { exitCode, output };
}

async function waitForHealth(baseUrl: string): Promise<void> {
  const timing = { timeout: READY_TIMEOUT_MILLISECONDS, interval: READY_POLL_MILLISECONDS };
  await vi.waitFor(() => checkServerHealth(baseUrl), timing);
}
