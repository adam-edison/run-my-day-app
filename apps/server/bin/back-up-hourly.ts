import { setTimeout as wait } from 'node:timers/promises';

import { createCheckedBackup } from '../src/backup/back-up-database';
import { type BackupSettings, parseBackupSettings } from '../src/backup/backup-settings';

const MILLISECONDS_PER_HOUR = 3_600_000;

const settings = parseBackupSettings(process.env);

for (;;) {
  await waitForNextHour();
  await createBackupOrReportFailure(settings);
}

async function createBackupOrReportFailure(backupSettings: BackupSettings): Promise<void> {
  try {
    const backupName = await createCheckedBackup(backupSettings);
    process.stdout.write(`Saved the backup ${backupName}\n`);
  } catch (error) {
    process.stderr.write(`The backup failed: ${String(error)}\n`);
  }
}

async function waitForNextHour(): Promise<void> {
  const millisecondsIntoHour = Date.now() % MILLISECONDS_PER_HOUR;
  await wait(MILLISECONDS_PER_HOUR - millisecondsIntoHour);
}
