import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';

import { vi } from 'vitest';

import { runCompose } from './docker-commands';
import type { SelfHostedInstall, ServerAccess, ServiceState } from './self-hosted-install.domain';

const LOG_WAIT = { timeout: 60_000, interval: 1000 };

export function readBackupTables(install: SelfHostedInstall, backupName: string): string {
  const args = [
    'run',
    '--rm',
    '--no-TTY',
    '--no-deps',
    'restore',
    'sh',
    '-ec',
    `folder=$(mktemp -d); trap 'rm -rf "$folder"' EXIT; ` +
      'age -d -i - -o "$folder/backup.tar" "/backups/$1"; ' +
      'tar -xf "$folder/backup.tar" -C "$folder"; pg_restore -l "$folder/database.dump"',
    'list-backup',
    backupName,
  ];
  const result = runCompose(install, args, `${install.privateKey}\n`);
  assert.equal(result.exitCode, 0, result.output);
  return result.output;
}

export function listMigrationProbeTables(install: SelfHostedInstall): string {
  const args = [
    'exec',
    '--no-TTY',
    'postgres',
    'sh',
    '-ec',
    'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Atc ' +
      `"select to_regclass('public.self_hosting_update')"`,
  ];
  const result = runCompose(install, args);
  assert.equal(result.exitCode, 0, result.output);
  return result.output.trim();
}

export function findServiceState(install: SelfHostedInstall, service: string): ServiceState {
  const psArgs = ['ps', '--all', '--format', 'json', service];
  const { exitCode, output } = runCompose(install, psArgs);
  assert.equal(exitCode, 0, output);
  const { State, Health, Image } = JSON.parse(output);
  return { state: State, health: Health, image: Image };
}

export function readServerAccess(install: SelfHostedInstall): ServerAccess {
  const configResult = runCompose(install, ['config', '--format', 'json']);
  assert.equal(configResult.exitCode, 0, configResult.output);
  const { server } = JSON.parse(configResult.output).services;
  const envResult = runCompose(install, ['exec', '--no-TTY', 'server', 'env']);
  assert.equal(envResult.exitCode, 0, envResult.output);
  const configuredSettings = Object.keys(server.environment);
  const containerSettings = envResult.output.split('\n');
  const settingLines = [...configuredSettings, ...containerSettings];
  const ownerAndBackupSettings = settingLines.filter(line =>
    /^(DATABASE_OWNER|BACKUP)_/.test(line)
  );
  const folderArgs = ['exec', '--no-TTY', 'server', 'test', '-e', '/backups'];
  const folderResult = runCompose(install, folderArgs);
  return {
    ownerAndBackupSettings,
    configuredVolumes: server.volumes,
    hasBackupFolder: folderResult.exitCode === 0,
  };
}

export function readStartPeriod(install: SelfHostedInstall, setting: string): string {
  const env = { ...install.env, RUN_MY_DAY_MAINTENANCE_START_PERIOD: setting };
  const settingInstall = { ...install, env };
  const { exitCode, output } = runCompose(settingInstall, ['config', '--format', 'json']);
  assert.equal(exitCode, 0, output);
  const { services } = JSON.parse(output);
  return services['database-maintenance'].healthcheck.start_period;
}

export async function startMaintenanceBeforeDatabase(install: SelfHostedInstall): Promise<string> {
  const upArgs = ['up', '--detach', '--no-deps', 'database-maintenance'];
  const upResult = runCompose(install, upArgs);
  assert.equal(upResult.exitCode, 0, upResult.output);
  await vi.waitFor(() => checkWaitingLog(install), LOG_WAIT);
  return findMaintenanceContainerId(install);
}

export function findMaintenanceContainerId(install: SelfHostedInstall): string {
  const { exitCode, output } = runCompose(install, ['ps', '--quiet', 'database-maintenance']);
  assert.equal(exitCode, 0, output);
  return output.trim();
}

export function listBackupNames({ backupFolder }: SelfHostedInstall): string[] {
  const fileNames = readdirSync(backupFolder);
  const backupNames = fileNames.filter(fileName => fileName.endsWith('.tar.age'));
  return backupNames.sort();
}

export function findStartupBackup(install: SelfHostedInstall): string {
  const result = runCompose(install, ['logs', '--no-log-prefix', 'database-maintenance']);
  assert.equal(result.exitCode, 0, result.output);
  const backupName = /"backupName":"([^"]+)"/.exec(result.output)?.[1];
  assert(backupName !== undefined, result.output);
  return backupName;
}

function checkWaitingLog(install: SelfHostedInstall): void {
  const { output } = runCompose(install, ['logs', 'database-maintenance']);
  const isWaiting = output.includes('Waiting for the database');
  assert(isWaiting, output);
}
