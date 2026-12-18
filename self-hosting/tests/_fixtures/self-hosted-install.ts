import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir, userInfo } from 'node:os';
import { join, resolve } from 'node:path';

import { runCommand, runCompose, startContainers, stopContainers } from './docker-commands';
import { FIRST_VERSION, IMAGE, runName } from './server-images';
import type {
  BackupKey,
  CommandResult,
  SelfHostedInstall,
  SettingChange,
  SettingsFileInput,
} from './self-hosted-install.domain';

const REPOSITORY_FOLDER = resolve(import.meta.dirname, '../../..');
const COPIED_PATHS = [
  'compose.yaml',
  '.env.example',
  'docker/database',
  'docker/garage',
  'self-hosting',
];
const SETTINGS_FILE_NAME = '.env';
const OWNER_ONLY_FILE_MODE = 0o600;
const RANDOM_VALUE_BYTES = 32;
const PORT_TIMEOUT_MILLISECONDS = 5000;
const SHORT_START_PERIOD = '40s';

export async function createSelfHostedInstall(): Promise<SelfHostedInstall> {
  const folder = createInstallFolder();
  const backupFolder = join(folder, 'backups');
  mkdirSync(backupFolder, { recursive: true });
  const { publicKey, privateKey } = createBackupKey();
  const port = await findFreePort();
  const baseUrl = `http://localhost:${port}`;
  const { uid, gid } = userInfo();
  const settings = {
    RUN_MY_DAY_IMAGE: IMAGE,
    RUN_MY_DAY_VERSION: FIRST_VERSION,
    RUN_MY_DAY_USER_ID: String(uid),
    RUN_MY_DAY_GROUP_ID: String(gid),
    RUN_MY_DAY_MAINTENANCE_START_PERIOD: SHORT_START_PERIOD,
    PORT: String(port),
    BETTER_AUTH_URL: baseUrl,
    BACKUP_FOLDER: backupFolder,
    BACKUP_PUBLIC_KEY: publicKey,
    DATABASE_OWNER_PASSWORD: createPassword(),
    DATABASE_APP_PASSWORD: createPassword(),
    DATABASE_AUTH_PASSWORD: createPassword(),
    BETTER_AUTH_SECRET: randomBytes(RANDOM_VALUE_BYTES).toString('base64'),
    GARAGE_RPC_SECRET: randomBytes(RANDOM_VALUE_BYTES).toString('hex'),
    IMAGE_STORAGE_ACCESS_KEY_ID: `GK${randomBytes(12).toString('hex')}`,
    IMAGE_STORAGE_SECRET_ACCESS_KEY: randomBytes(RANDOM_VALUE_BYTES).toString('hex'),
  };
  writeSettingsFile({ folder, settings });
  const env = {
    PATH: process.env.PATH,
    HOME: process.env.HOME,
    COMPOSE_PROJECT_NAME: `run-my-day-test-${runName}`,
  };
  return { folder, backupFolder, baseUrl, publicKey, privateKey, env };
}

export function updateServer(install: SelfHostedInstall, version: string): CommandResult {
  stopContainers(install);
  changeVersion(install, version);
  return startContainers(install);
}

export function changeVersion({ folder }: SelfHostedInstall, version: string): void {
  changeSetting({ folder, name: 'RUN_MY_DAY_VERSION', value: version });
}

export function changeBackupPublicKey({ folder }: SelfHostedInstall, value: string): void {
  changeSetting({ folder, name: 'BACKUP_PUBLIC_KEY', value });
}

export function removeImageStorage(install: SelfHostedInstall): void {
  stopContainers(install);
  const volumeName = `${install.env.COMPOSE_PROJECT_NAME}_images`;
  const result = runCommand({ command: 'docker', commandArgs: ['volume', 'rm', volumeName] });
  assert.equal(result.exitCode, 0, result.output);
}

export function removeSelfHostedInstall(install: SelfHostedInstall | undefined): void {
  if (install !== undefined) {
    const result = runCompose(install, [
      '--profile',
      'restore',
      'down',
      '--volumes',
      '--remove-orphans',
    ]);
    rmSync(install.folder, { recursive: true, force: true });
    assert.equal(result.exitCode, 0, result.output);
  }
}

function createInstallFolder(): string {
  const systemFolder = tmpdir();
  const folderPrefix = join(systemFolder, 'run-my-day-self-hosting-');
  const folder = mkdtempSync(folderPrefix);
  COPIED_PATHS.forEach(path => {
    const sourcePath = join(REPOSITORY_FOLDER, path);
    const copyPath = join(folder, path);
    cpSync(sourcePath, copyPath, { recursive: true });
  });
  return folder;
}

function createBackupKey(): BackupKey {
  const commandArgs = ['run', '--rm', `${IMAGE}:${FIRST_VERSION}`, 'age-keygen', '-pq'];
  const { exitCode, output } = runCommand({ command: 'docker', commandArgs });
  assert.equal(exitCode, 0, output);
  const publicKey = findFirstGroup(output, /^# public key: (age1pq1\S+)$/m);
  const privateKey = findFirstGroup(output, /^(AGE-SECRET-KEY-PQ-1\S+)$/m);
  return { publicKey, privateKey };
}

function findFirstGroup(text: string, pattern: RegExp): string {
  const firstGroup = pattern.exec(text)?.[1];
  assert(firstGroup !== undefined, `Expected ${pattern}`);
  return firstGroup;
}

async function findFreePort(): Promise<number> {
  const portProbe = createServer();
  const signal = AbortSignal.timeout(PORT_TIMEOUT_MILLISECONDS);
  portProbe.listen(0, '127.0.0.1');
  await once(portProbe, 'listening', { signal });
  const address = portProbe.address();
  assert(typeof address === 'object');
  assert(address !== null);
  portProbe.close();
  await once(portProbe, 'close', { signal });
  return address.port;
}

function writeSettingsFile({ folder, settings }: SettingsFileInput): void {
  const examplePath = join(folder, '.env.example');
  const settingsPath = join(folder, SETTINGS_FILE_NAME);
  const exampleText = readFileSync(examplePath, 'utf8');
  writeFileSync(settingsPath, exampleText, { mode: OWNER_ONLY_FILE_MODE });
  Object.entries(settings).forEach(([name, value]) => changeSetting({ folder, name, value }));
}

function changeSetting({ folder, name, value }: SettingChange): void {
  const settingsPath = join(folder, SETTINGS_FILE_NAME);
  const settingsText = readFileSync(settingsPath, 'utf8');
  const settingLine = new RegExp(`^${name}=.*$`, 'm');
  assert.match(settingsText, settingLine);
  const changedText = settingsText.replace(settingLine, `${name}=${value}`);
  writeFileSync(settingsPath, changedText);
}

function createPassword(): string {
  return randomBytes(RANDOM_VALUE_BYTES).toString('hex');
}
