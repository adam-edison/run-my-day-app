import { type ChildProcess, spawn, spawnSync } from 'node:child_process';

import { findFreeServerAddress } from '../../apps/server/tests/_fixtures/server-child';
import {
  APP_FOLDER,
  type PhoneTest,
  runMaestro,
  runPhoneTest,
  runStep,
  waitUntil,
} from '../_fixtures/phone-test';

const PHONE_POLL_MILLISECONDS = 1000;
const PHONE_POLL_LIMIT = 180;

async function runAndroidTest({ serverAddress, env }: PhoneTest): Promise<void> {
  const metroAddress = await findFreeServerAddress();
  const metro = startMetro(metroAddress.port, env);

  try {
    connectPhonePort(serverAddress.port);
    connectPhonePort(metroAddress.port);
    installApp(metroAddress.port, env);
    runMaestro('android', env);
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

async function isPhoneReady(): Promise<boolean> {
  const bootArgs = ['shell', 'getprop', 'sys.boot_completed'];
  const { stdout } = spawnSync('adb', bootArgs, { encoding: 'utf8' });
  return stdout.trim() === '1';
}

await waitUntil({
  check: isPhoneReady,
  pollMilliseconds: PHONE_POLL_MILLISECONDS,
  pollsLeft: PHONE_POLL_LIMIT,
  failureMessage: 'No Android phone or emulator was ready',
});
await runPhoneTest(runAndroidTest);
