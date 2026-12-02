import type { BackupSettings } from './backup-settings';
import { writeBackupStatus } from './backup-status';
import { createBackup, deleteExpiredBackups } from './create-backup';

export async function createCheckedBackup(settings: BackupSettings): Promise<string> {
  const createdAt = new Date();
  const checkedAt = createdAt.toISOString();

  try {
    const backupName = await createBackup(settings, createdAt);
    await deleteExpiredBackups(settings);
    await writeBackupStatus(settings.directory, { checkedAt, failure: null });
    return backupName;
  } catch (error) {
    const failure = String(error);
    await writeBackupStatus(settings.directory, { checkedAt, failure });
    throw error;
  }
}
