import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { type PhoneTest, runMaestro, runPhoneTest, runStep } from '../_fixtures/phone-test';
import { findSavedApp, type SavedApp } from './saved-app';

const ONE_CHIP_SETTINGS = resolve(import.meta.dirname, 'one-chip.xcconfig');
const DEVICE_NAME = process.env.IOS_DEVICE ?? 'iPhone 17';

async function runIosTest({ env }: PhoneTest): Promise<void> {
  const savedApp = findSavedApp();
  startSimulator(env);
  installApp(savedApp, env);
  runMaestro('ios', env);
}

function startSimulator(env: NodeJS.ProcessEnv): void {
  const commandArgs = ['simctl', 'bootstatus', DEVICE_NAME, '-b'];
  runStep({ command: 'xcrun', commandArgs, env });
}

function installApp(savedApp: SavedApp, env: NodeJS.ProcessEnv): void {
  if (existsSync(savedApp.appPath)) {
    installSavedApp(savedApp, env);
    return;
  }

  buildAndInstallApp(savedApp, env);
}

function installSavedApp({ appPath }: SavedApp, env: NodeJS.ProcessEnv): void {
  const temporaryFolder = tmpdir();
  const updatedAppPrefix = join(temporaryFolder, 'run-my-day-ios-app-');
  const updatedAppFolder = mkdtempSync(updatedAppPrefix);
  const updatedAppPath = join(updatedAppFolder, 'RunMyDay.app');
  const updateOptions = ['--source-app', appPath, '--output', updatedAppPath];
  const updateArgs = ['run', 'update:ios', '--', ...updateOptions];
  const installArgs = ['simctl', 'install', DEVICE_NAME, updatedAppPath];
  runStep({ command: 'npm', commandArgs: updateArgs, env });
  runStep({ command: 'xcrun', commandArgs: installArgs, env });
  rmSync(updatedAppFolder, { recursive: true });
}

function buildAndInstallApp({ folder }: SavedApp, env: NodeJS.ProcessEnv): void {
  const prebuildArgs = ['expo', 'prebuild', '--platform', 'ios'];
  const installArgs = [
    'expo',
    'run:ios',
    '--configuration',
    'Release',
    '--no-bundler',
    '--device',
    DEVICE_NAME,
    '--output',
    folder,
  ];
  const buildEnv = { ...env, XCODE_XCCONFIG_FILE: ONE_CHIP_SETTINGS };
  runStep({ command: 'npx', commandArgs: prebuildArgs, env });
  runStep({ command: 'npx', commandArgs: installArgs, env: buildEnv });
}

await runPhoneTest(runIosTest);
