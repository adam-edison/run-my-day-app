import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';

import type { BackupSettings } from './backup-settings';
import { runProgram } from './run-program';

const DELETE_CURRENT_DATA = `
  drop schema if exists drizzle cascade;
  drop schema public cascade;
  create schema public authorization pg_database_owner;
  grant usage on schema public to public;
`;

interface RestoreInput {
  settings: BackupSettings;
  backupName: string;
  privateKey: string;
}

export async function restoreBackup(input: RestoreInput): Promise<void> {
  const systemFolder = tmpdir();
  const folderPrefix = join(systemFolder, 'run-my-day-restore-');
  const privateFolder = await mkdtemp(folderPrefix);

  try {
    const dumpPath = join(privateFolder, 'database.dump');
    const scriptPath = join(privateFolder, 'database.sql');
    writeDecryptedDump(input, dumpPath);
    writeRestoreScript({ settings: input.settings, dumpPath, scriptPath });
    restoreDatabase(input.settings, scriptPath);
  } finally {
    await rm(privateFolder, { recursive: true });
  }
}

export function countUsers({ databaseEnv }: BackupSettings): number {
  const queryArgs = ['--no-psqlrc', '--no-password', '--tuples-only'];
  const queryCommand = ['--command', 'select count(*) from "user"'];
  const commandArgs = [...queryArgs, ...queryCommand];
  const output = runProgram({ command: 'psql', commandArgs, env: databaseEnv });
  return Number(output);
}

function writeDecryptedDump(input: RestoreInput, dumpPath: string): void {
  const { settings, backupName, privateKey } = input;
  const backupPath = join(settings.directory, basename(backupName));
  const decryptArgs = ['--decrypt', '--identity', '-', '--output', dumpPath, backupPath];
  runProgram({
    command: 'age',
    commandArgs: decryptArgs,
    env: settings.databaseEnv,
    input: privateKey,
  });
}

interface RestoreScriptInput {
  settings: BackupSettings;
  dumpPath: string;
  scriptPath: string;
}

function writeRestoreScript({ settings, dumpPath, scriptPath }: RestoreScriptInput): void {
  const commandArgs = [`--file=${scriptPath}`, dumpPath];
  runProgram({ command: 'pg_restore', commandArgs, env: settings.databaseEnv });
}

function restoreDatabase({ databaseEnv }: BackupSettings, scriptPath: string): void {
  const connectionArgs = ['--no-psqlrc', '--no-password', '--quiet'];
  const transactionArgs = ['--single-transaction', '--set=ON_ERROR_STOP=1'];
  const inputArgs = ['--command', DELETE_CURRENT_DATA, '--file', scriptPath];
  const commandArgs = [...connectionArgs, ...transactionArgs, ...inputArgs];
  runProgram({ command: 'psql', commandArgs, env: databaseEnv });
}
