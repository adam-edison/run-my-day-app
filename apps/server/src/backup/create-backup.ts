import { mkdir, mkdtemp, readdir, rename, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { listBackups, toBackupName } from './backup-name';
import { listExpiredBackups } from './backup-retention';
import type { BackupSettings } from './backup-settings';
import { runProgram } from './run-program';

export async function createBackup(settings: BackupSettings, createdAt: Date): Promise<string> {
  await mkdir(settings.directory, { recursive: true });
  const systemFolder = tmpdir();
  const folderPrefix = join(systemFolder, 'run-my-day-backup-');
  const privateFolder = await mkdtemp(folderPrefix);

  try {
    const dumpPath = join(privateFolder, 'database.dump');
    await writeDump(settings, dumpPath);
    return await writeEncryptedDump({ settings, dumpPath, createdAt });
  } finally {
    await rm(privateFolder, { recursive: true });
  }
}

export async function deleteExpiredBackups({ directory }: BackupSettings): Promise<void> {
  const fileNames = await readdir(directory);
  const backups = listBackups(fileNames);
  const expiredBackups = listExpiredBackups(backups);
  const deletions = expiredBackups.map(({ name }) => rm(join(directory, name)));
  await Promise.all(deletions);
}

async function writeDump({ databaseEnv }: BackupSettings, dumpPath: string): Promise<void> {
  const dumpArgs = ['--format=custom', `--file=${dumpPath}`, '--no-password'];
  runProgram({ command: 'pg_dump', commandArgs: dumpArgs, env: databaseEnv });
  await checkNotEmpty(dumpPath);
  runProgram({ command: 'pg_restore', commandArgs: ['--list', dumpPath], env: databaseEnv });
}

interface EncryptedDumpInput {
  settings: BackupSettings;
  dumpPath: string;
  createdAt: Date;
}

async function writeEncryptedDump(input: EncryptedDumpInput): Promise<string> {
  const { settings, dumpPath, createdAt } = input;
  const backupName = toBackupName(createdAt);
  const backupPath = join(settings.directory, backupName);
  const partialPath = `${backupPath}.partial`;
  const encryptArgs = ['-r', settings.publicKey, '-o', partialPath, dumpPath];

  try {
    runProgram({ command: 'age', commandArgs: encryptArgs, env: settings.databaseEnv });
    await checkNotEmpty(partialPath);
    await rename(partialPath, backupPath);
  } finally {
    await rm(partialPath, { force: true });
  }

  return backupName;
}

async function checkNotEmpty(path: string): Promise<void> {
  const { size } = await stat(path);

  if (size === 0) {
    throw new Error('The backup file is empty');
  }
}
