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
const PHONE_POLL_MILLISECONDS = 1000;
const PHONE_POLL_LIMIT = 180;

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

async function runAndroidTests(): Promise<void> {
  await waitForPhone();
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
    await waitForHealth(serverAddress.baseUrl);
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

async function waitForPhone(): Promise<void> {
  await waitUntil({
    check: isPhoneReady,
    pollMilliseconds: PHONE_POLL_MILLISECONDS,
    pollsLeft: PHONE_POLL_LIMIT,
    failureMessage: 'No Android phone or emulator was ready',
  });
}

async function waitForHealth(baseUrl: string): Promise<void> {
  await waitUntil({
    check: () => isServerHealthy(baseUrl),
    pollMilliseconds: HEALTH_POLL_MILLISECONDS,
    pollsLeft: HEALTH_POLL_LIMIT,
    failureMessage: `The server at ${baseUrl} did not answer`,
  });
}

async function waitUntil(poll: Poll): Promise<void> {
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

async function isPhoneReady(): Promise<boolean> {
  const bootArgs = ['shell', 'getprop', 'sys.boot_completed'];
  const { stdout } = spawnSync('adb', bootArgs, { encoding: 'utf8' });
  return stdout.trim() === '1';
}

async function isServerHealthy(baseUrl: string): Promise<boolean> {
  return checkServerHealth(baseUrl).then(
    () => true,
    () => false
  );
}

await runAndroidTests();
