import type { ChildProcess } from 'node:child_process';
import { once } from 'node:events';

import { inject, onTestFinished, vi } from 'vitest';

import type { DatabaseTestSettings } from './database/database.domain';
import {
  checkServerHealth,
  createServerEnv,
  findFreeServerAddress,
  startServerChild,
} from './server-child';
import type { RunningServer, ServerExit } from './server-process.domain';

const READY_TIMEOUT_MILLISECONDS = 15_000;
const READY_POLL_MILLISECONDS = 100;

export async function startServerProcess(
  databaseSettings: DatabaseTestSettings
): Promise<RunningServer> {
  const serverAddress = await findFreeServerAddress();
  const { baseUrl } = serverAddress;
  const env = createServerEnv(databaseSettings, inject('imageStorageSettings'), serverAddress);
  const child = startServerChild(env, ['ignore', 'pipe', 'inherit']);
  const closed = once(child, 'close');
  const outputChunks: string[] = [];
  const collectChunk = addOutputChunk.bind(undefined, outputChunks);
  child.stdout?.on('data', collectChunk);

  onTestFinished(async () => {
    child.kill('SIGTERM');
    await closed;
  });
  await waitForHealth(baseUrl);
  return { baseUrl, readOutput: () => outputChunks.join('') };
}

export async function runServerProcessWithSettings(
  databaseSettings: DatabaseTestSettings,
  changedSettings: NodeJS.ProcessEnv
): Promise<ServerExit> {
  const serverAddress = await findFreeServerAddress();
  const env = createServerEnv(databaseSettings, inject('imageStorageSettings'), serverAddress);
  return runServerUntilExit({ ...env, ...changedSettings });
}

export async function runServerProcessWithoutSetting(
  databaseSettings: DatabaseTestSettings,
  settingName: string
): Promise<ServerExit> {
  const serverAddress = await findFreeServerAddress();
  const env = createServerEnv(databaseSettings, inject('imageStorageSettings'), serverAddress);
  const envEntries = Object.entries(env).filter(([name]) => name !== settingName);
  const envWithoutSetting = Object.fromEntries(envEntries);
  return runServerUntilExit(envWithoutSetting);
}

function runServerUntilExit(env: NodeJS.ProcessEnv): Promise<ServerExit> {
  const child = startServerChild(env, ['ignore', 'pipe', 'pipe']);
  onTestFinished(stopChild.bind(undefined, child));
  return readServerExit(child);
}

function stopChild(child: ChildProcess): void {
  child.kill('SIGTERM');
}

async function readServerExit(child: ChildProcess): Promise<ServerExit> {
  const outputChunks: string[] = [];
  const collectChunk = addOutputChunk.bind(undefined, outputChunks);

  child.stdout?.on('data', collectChunk);
  child.stderr?.on('data', collectChunk);
  await once(child, 'close');
  const { exitCode } = child;
  const output = outputChunks.join('');
  return { exitCode, output };
}

function addOutputChunk(outputChunks: string[], chunk: Buffer): void {
  const text = chunk.toString();
  outputChunks.push(text);
}

async function waitForHealth(baseUrl: string): Promise<void> {
  const timing = { timeout: READY_TIMEOUT_MILLISECONDS, interval: READY_POLL_MILLISECONDS };
  await vi.waitFor(() => checkServerHealth(baseUrl), timing);
}
