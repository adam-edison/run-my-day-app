import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { z } from 'zod';

const STATUS_FILE_NAME = 'backup-status.json';

const backupStatusSchema = z.object({
  checkedAt: z.iso.datetime(),
  failure: z.string().nullable(),
});

export type BackupStatus = z.infer<typeof backupStatusSchema>;

export async function writeBackupStatus(directory: string, status: BackupStatus): Promise<void> {
  const statusPath = join(directory, STATUS_FILE_NAME);
  const statusText = JSON.stringify(status);
  await writeFile(statusPath, statusText);
}

export async function readBackupStatus(directory: string): Promise<BackupStatus> {
  const statusPath = join(directory, STATUS_FILE_NAME);
  const statusText = await readFile(statusPath, 'utf8');
  const status: unknown = JSON.parse(statusText);
  return backupStatusSchema.parse(status);
}
