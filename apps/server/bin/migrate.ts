import { createCheckedBackup } from '../src/backup/back-up-database';
import { parseBackupSettings } from '../src/backup/backup-settings';
import { runProgram } from '../src/backup/run-program';

const settings = parseBackupSettings(process.env);
const backupName = await createCheckedBackup(settings);
process.stdout.write(`Saved the backup ${backupName}\n`);

const migrationOutput = runProgram({
  command: 'drizzle-kit',
  commandArgs: ['migrate'],
  env: process.env,
});
process.stdout.write(migrationOutput);
