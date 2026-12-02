import { text } from 'node:stream/consumers';

import { parseBackupSettings } from '../src/backup/backup-settings';
import { countUsers, restoreBackup } from '../src/backup/restore-backup';

const [, , backupName] = process.argv;

if (backupName === undefined) {
  throw new Error('Give the name of the backup to restore');
}

const settings = parseBackupSettings(process.env);
const privateKey = await text(process.stdin);
await restoreBackup({ settings, backupName, privateKey });
const userCount = countUsers(settings);
process.stdout.write(`Restored ${backupName} with ${userCount} users\n`);
