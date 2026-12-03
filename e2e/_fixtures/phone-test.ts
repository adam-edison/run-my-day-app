import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';

import type { TestPostgres } from '../../apps/server/tests/_fixtures/database/database-test-settings';
import { startLocalPostgres } from '../../apps/server/tests/_fixtures/database/local-postgres';
import { startTestPostgres } from '../../apps/server/tests/_fixtures/database/test-postgres';
import {
  checkServerHealth,
  createServerEnv,
  findFreeServerAddress,
  type ServerAddress,
  startServerChild,
  stopServerChild,
} from '../../apps/server/tests/_fixtures/server-child';

const HEALTH_POLL_MILLISECONDS = 200;
const HEALTH_POLL_LIMIT = 100;

export const APP_FOLDER = resolve(import.meta.dirname, '../../apps/app');

export interface PhoneTest {
  serverAddress: ServerAddress;
  env: NodeJS.ProcessEnv;
}

interface Step {
  command: string;
  commandArgs: string[];
  env: NodeJS.ProcessEnv;
}

interface Poll {
  check: () => Promise<boolean>;
  pollMilliseconds: number;
  pollsLeft: number;
  failureMessage: string;
}

export async function runPhoneTest(
  runTest: (phoneTest: PhoneTest) => Promise<void>
): Promise<void> {
  const testPostgres = await startPhoneTestPostgres();
  const serverAddress = await findFreeServerAddress();
  const serverEnv = createServerEnv(testPostgres.settings, serverAddress);
  const server = startServerChild(serverEnv, ['ignore', 'ignore', 'inherit']);

  try {
    await waitForHealth(serverAddress.baseUrl);
    const env = { ...process.env, EXPO_PUBLIC_SERVER_URL: serverAddress.baseUrl };
    await runTest({ serverAddress, env });
  } finally {
    await stopServerChild(server);
    await testPostgres.stop();
  }
}

export function runMaestro(platform: string, env: NodeJS.ProcessEnv): void {
  const commandArgs = ['--platform', platform, 'test', '.maestro'];
  runStep({ command: 'maestro', commandArgs, env });
}

export function runStep({ command, commandArgs, env }: Step): void {
  const { status } = spawnSync(command, commandArgs, { cwd: APP_FOLDER, env, stdio: 'inherit' });

  if (status !== 0) {
    throw new Error(`${command} stopped with exit code ${status}`);
  }
}

export async function waitUntil(poll: Poll): Promise<void> {
  const isDone = await poll.check();

  if (isDone) {
    return;
  }

  if (poll.pollsLeft === 0) {
    throw new Error(poll.failureMessage);
  }

  await wait(poll.pollMilliseconds);
  await waitUntil({ ...poll, pollsLeft: poll.pollsLeft - 1 });
}

async function startPhoneTestPostgres(): Promise<TestPostgres> {
  const programFolder = process.env.TEST_POSTGRES_PROGRAM_FOLDER;

  if (programFolder === undefined) {
    return startTestPostgres();
  }

  return startLocalPostgres(programFolder);
}

async function waitForHealth(baseUrl: string): Promise<void> {
  await waitUntil({
    check: () => isServerHealthy(baseUrl),
    pollMilliseconds: HEALTH_POLL_MILLISECONDS,
    pollsLeft: HEALTH_POLL_LIMIT,
    failureMessage: `The server at ${baseUrl} did not answer`,
  });
}

async function isServerHealthy(baseUrl: string): Promise<boolean> {
  return checkServerHealth(baseUrl).then(
    () => true,
    () => false
  );
}
