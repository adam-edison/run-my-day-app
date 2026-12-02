import { type ChildProcess, spawn, spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';

import {
  startTestPostgres,
  stopTestPostgres,
  type TestPostgres,
} from '../../apps/server/tests/_fixtures/database/test-postgres';
import {
  checkServerHealth,
  createServerEnv,
  findFreeServerAddress,
  type ServerAddress,
  startServerChild,
  stopServerChild,
} from '../../apps/server/tests/_fixtures/server-child';

const APP_FOLDER = resolve(import.meta.dirname, '../../apps/app');
const HEALTH_POLL_MILLISECONDS = 200;
const HEALTH_POLL_LIMIT = 100;

interface Step {
  command: string;
  commandArgs: string[];
  env: NodeJS.ProcessEnv;
}

async function runAndroidTests(): Promise<void> {
  const testPostgres = await startTestPostgres();

  try {
    await runWithServer(testPostgres);
  } finally {
    await stopTestPostgres(testPostgres);
  }
}

async function runWithServer({ settings }: TestPostgres): Promise<void> {
  const serverAddress = await findFreeServerAddress();
  const serverEnv = createServerEnv(settings, serverAddress);
  const server = startServerChild(serverEnv, ['ignore', 'ignore', 'inherit']);

  try {
    await waitForHealth(serverAddress.baseUrl, HEALTH_POLL_LIMIT);
    await runWithMetro(serverAddress);
  } finally {
    await stopServerChild(server);
  }
}

async function runWithMetro({ port, baseUrl }: ServerAddress): Promise<void> {
  const metroAddress = await findFreeServerAddress();
  const env = { ...process.env, EXPO_PUBLIC_SERVER_URL: baseUrl };
  const metro = startMetro(metroAddress.port, env);

  try {
    connectPhonePort(port);
    connectPhonePort(metroAddress.port);
    installApp(metroAddress.port, env);
    runStep({ command: 'maestro', commandArgs: ['test', '.maestro'], env });
  } finally {
    metro.kill('SIGTERM');
  }
}

function installApp(metroPort: number, env: NodeJS.ProcessEnv): void {
  const prebuildArgs = ['expo', 'prebuild', '--platform', 'android'];
  const installArgs = [
    '--project-dir',
    'android',
    'app:installDebug',
    `-PreactNativeDevServerPort=${metroPort}`,
  ];
  runStep({ command: 'npx', commandArgs: prebuildArgs, env });
  runStep({ command: 'android/gradlew', commandArgs: installArgs, env });
}

function startMetro(metroPort: number, env: NodeJS.ProcessEnv): ChildProcess {
  const metroArgs = ['expo', 'start', '--port', String(metroPort)];
  return spawn('npx', metroArgs, { cwd: APP_FOLDER, env, stdio: 'ignore' });
}

function connectPhonePort(port: number): void {
  const commandArgs = ['reverse', `tcp:${port}`, `tcp:${port}`];
  runStep({ command: 'adb', commandArgs, env: process.env });
}

function runStep({ command, commandArgs, env }: Step): void {
  const { status } = spawnSync(command, commandArgs, { cwd: APP_FOLDER, env, stdio: 'inherit' });

  if (status !== 0) {
    throw new Error(`${command} stopped with exit code ${status}`);
  }
}

async function waitForHealth(baseUrl: string, pollsLeft: number): Promise<void> {
  const isHealthy = await isServerHealthy(baseUrl);

  if (isHealthy) {
    return;
  }

  if (pollsLeft === 0) {
    throw new Error(`The server at ${baseUrl} did not answer`);
  }

  await wait(HEALTH_POLL_MILLISECONDS);
  await waitForHealth(baseUrl, pollsLeft - 1);
}

async function isServerHealthy(baseUrl: string): Promise<boolean> {
  return checkServerHealth(baseUrl).then(
    () => true,
    () => false
  );
}

await runAndroidTests();
