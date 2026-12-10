import type {
  BackupStatus,
  BackupStatusRepositoryInterface,
} from '../../../src/backup/backup.domain';

export class BackupStatusRepositoryFake implements BackupStatusRepositoryInterface {
  backupTime?: Date;

  async upsertBackupTime(backedUpAt: Date): Promise<void> {
    this.backupTime = backedUpAt;
  }

  async readBackupStatus(): Promise<BackupStatus> {
    return { backedUpAt: this.backupTime };
  }
}
