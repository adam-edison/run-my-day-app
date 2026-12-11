import assert from 'node:assert';

import {
  type Backup,
  type BackupServiceInterface,
  toBackupName,
} from '../../../src/backup/backup.domain';
import { createUnendingPromise } from '../unending-promise.fake';

export class BackupServiceFake implements BackupServiceInterface {
  backupAttemptCount = 0;

  async createCheckedBackup(): Promise<Backup> {
    this.backupAttemptCount += 1;
    const date = this.backupAttemptCount === 1 ? '2026-12-02T15:00:00Z' : '2026-12-02T16:00:00Z';
    return createBackup(date);
  }

  async deleteExpiredBackups(): Promise<void> {}
}

export class FailedBackupServiceFake extends BackupServiceFake {
  override async createCheckedBackup(): Promise<Backup> {
    await super.createCheckedBackup();
    throw new Error('The backup folder is full');
  }
}

export class FailedDeletionBackupServiceFake extends BackupServiceFake {
  override async deleteExpiredBackups(): Promise<void> {
    throw new Error('The backup folder is read-only');
  }
}

export class SecondBackupFailsServiceFake implements BackupServiceInterface {
  backupAttemptCount = 0;
  private readonly attempts = [
    async () => createBackup('2026-12-02T15:00:00Z'),
    async () => {
      throw new Error('The backup folder is full');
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

function createBackup(date: string): Backup {
  const createdAt = new Date(date);
  const name = toBackupName(createdAt, '51c07f6a-47ff-4ef5-bc9b-8f114473f713');
  return { name, createdAt };
}
