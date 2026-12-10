import 'varlock/auto-load';

import { text } from 'node:stream/consumers';

import { createRestoreContainer } from '../src/restore.container';

const [, , backupName] = process.argv;

if (backupName === undefined) {
  throw new Error('Give the name of the backup to restore.');
}

const { restoreService, loggerClient } = createRestoreContainer().cradle;

try {
  const privateKey = await text(process.stdin);
  await restoreService.restoreBackup({ backupName, privateKey });
  loggerClient.info('Restored the backup', { backupName });
} catch (error) {
  loggerClient.error(
    error,
    'The backup could not be restored. Check the backup file, private key, and database settings.'
  );
  process.exitCode = 1;
}
