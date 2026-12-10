import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir, userInfo } from 'node:os';
import { join, resolve } from 'node:path';

import { runCommand, runCompose, startContainers, stopContainers } from './docker-commands';
import type {
  BackupKey,
  CommandResult,
  SelfHostedInstall,
  SettingChange,
  SettingsFileInput,
} from './self-hosted-install.domain';

const REPOSITORY_FOLDER = resolve(import.meta.dirname, '../../..');
const IMAGE = 'run-my-day-server';
const COPIED_PATHS = ['compose.yaml', '.env.example', 'docker/database', 'self-hosting'];
const SETTINGS_FILE_NAME = '.env';
const OWNER_ONLY_FILE_MODE = 0o600;
const RANDOM_VALUE_BYTES = 32;
const RUN_NAME_BYTES = 4;
const MIGRATIONS_PATH = '/app/apps/server/drizzle';
const PORT_TIMEOUT_MILLISECONDS = 5000;
const SHORT_START_PERIOD = '40s';
const runName = randomBytes(RUN_NAME_BYTES).toString('hex');

const FIRST_VERSION = `0.0.1-test.${runName}`;
export const SECOND_VERSION = `0.0.2-test.${runName}`;
export const SECOND_IMAGE = `${IMAGE}:${SECOND_VERSION}`;

export function buildTestImages(): void {
  const buildScript = join(REPOSITORY_FOLDER, 'self-hosting/build-image.sh');
  const firstBuild = runCommand({ command: 'sh', commandArgs: [buildScript, FIRST_VERSION] });
  assert.equal(firstBuild.exitCode, 0, firstBuild.output);
  const journalPath = join(REPOSITORY_FOLDER, 'apps/server/drizzle/meta/_journal.json');
  const journal = JSON.parse(readFileSync(journalPath, 'utf8'));
  journal.entries.push({
    idx: journal.entries.length,
    version: '7',
    when: journal.entries.at(-1).when + 1,
    tag: 'self_hosting_update',
    breakpoints: true,
  });
  const input = `FROM ${IMAGE}:${FIRST_VERSION}
USER root
COPY <<'SQL' ${MIGRATIONS_PATH}/self_hosting_update.sql
CREATE TABLE self_hosting_update (id integer PRIMARY KEY);
SQL
COPY <<'JSON' ${MIGRATIONS_PATH}/meta/_journal.json
${JSON.stringify(journal)}
JSON
USER node
`;
  const secondBuild = runCommand({
    command: 'docker',
    commandArgs: ['build', '--tag', SECOND_IMAGE, '-'],
    input,
  });
  assert.equal(secondBuild.exitCode, 0, secondBuild.output);
}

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

  for (const image of [`${IMAGE}:${FIRST_VERSION}`, SECOND_IMAGE]) {
    const inspection = runCommand({ command: 'docker', commandArgs: ['image', 'inspect', image] });
    if (inspection.exitCode === 0) {
      const result = runCommand({ command: 'docker', commandArgs: ['image', 'rm', image] });
      assert.equal(result.exitCode, 0, result.output);
    }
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
