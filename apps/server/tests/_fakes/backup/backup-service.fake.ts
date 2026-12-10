import assert from 'node:assert';

import type { Backup, BackupServiceInterface } from '../../../src/backup/backup.domain';
import { createUnendingPromise } from '../unending-promise.fake';

export const FAKE_BACKUP: Backup = {
  name: 'run-my-day-2026-12-02T15-00-00.000Z-51c07f6a-47ff-4ef5-bc9b-8f114473f713.dump.age',
  createdAt: new Date('2026-12-02T15:00:00Z'),
};

export const HOURLY_BACKUP: Backup = {
  name: 'run-my-day-2026-12-02T16-00-00.000Z-51c07f6a-47ff-4ef5-bc9b-8f114473f713.dump.age',
  createdAt: new Date('2026-12-02T16:00:00Z'),
};

export const BACKUP_FAILURE = new Error('The backup folder is full');

export const DELETION_FAILURE = new Error('The backup folder is read-only');

export class BackupServiceFake implements BackupServiceInterface {
  backupAttemptCount = 0;

  async createCheckedBackup(): Promise<Backup> {
    this.backupAttemptCount += 1;
    return this.backupAttemptCount === 1 ? FAKE_BACKUP : HOURLY_BACKUP;
  }

  async deleteExpiredBackups(): Promise<void> {}
}

export class FailedBackupServiceFake extends BackupServiceFake {
  override async createCheckedBackup(): Promise<Backup> {
    await super.createCheckedBackup();
    throw BACKUP_FAILURE;
  }
}

export class FailedDeletionBackupServiceFake extends BackupServiceFake {
  override async deleteExpiredBackups(): Promise<void> {
    throw DELETION_FAILURE;
  }
}

export class SecondBackupFailsServiceFake implements BackupServiceInterface {
  backupAttemptCount = 0;
  private readonly attempts = [
    async () => FAKE_BACKUP,
    async () => {
      throw BACKUP_FAILURE;
    },
  ];

  async createCheckedBackup(): Promise<Backup> {
    const attempt = this.attempts[this.backupAttemptCount];
    assert(attempt !== undefined);
    this.backupAttemptCount += 1;
    return attempt();
  }

  async deleteExpiredBackups(): Promise<void> {}
}

export class UnendingBackupServiceFake implements BackupServiceInterface {
  backupAttemptCount = 0;

  async createCheckedBackup(): Promise<Backup> {
    this.backupAttemptCount += 1;
    return createUnendingPromise<Backup>();
  }

  async deleteExpiredBackups(): Promise<void> {}
}
