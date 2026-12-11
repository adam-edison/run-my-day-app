import 'varlock/auto-load';

import { text } from 'node:stream/consumers';

import { createRestoreContainer, type RestoreContainer } from '../src/restore.container';

async function main(): Promise<void> {
  const backupName = readBackupName();
  const container = createRestoreContainer();
  await attemptRestore(container, backupName);
}

function readBackupName(): string {
  const [, , backupName] = process.argv;

  if (backupName === undefined) {
    throw new Error('Give the name of the backup to restore.');
  }

  return backupName;
}

async function attemptRestore(container: RestoreContainer, backupName: string): Promise<void> {
  try {
    await restoreBackup(container, backupName);
  } catch (error) {
    reportRestoreFailure(container, error);
  }
}

async function restoreBackup(container: RestoreContainer, backupName: string): Promise<void> {
  const { restoreService, loggerClient } = container.cradle;
  const privateKey = await text(process.stdin);
  await restoreService.restoreBackup({ backupName, privateKey });

  loggerClient.info('Restored the backup', { backupName });
}

function reportRestoreFailure(container: RestoreContainer, error: unknown): void {
  const { loggerClient } = container.cradle;

  loggerClient.error(
    error,
    'The backup could not be restored. ' +
      'Check the backup file, private key, and database settings.'
  );
  process.exitCode = 1;
}

await main();
