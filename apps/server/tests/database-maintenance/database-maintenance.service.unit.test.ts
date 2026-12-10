import { describe, expect, it } from 'vitest';

import {
  BACKUP_FAILURE,
  DELETION_FAILURE,
  FAKE_BACKUP,
  HOURLY_BACKUP,
  FailedBackupServiceFake,
  FailedDeletionBackupServiceFake,
  SecondBackupFailsServiceFake,
  UnendingBackupServiceFake,
} from '../_fakes/backup/backup-service.fake';
import {
  FailedReadyFileClientFake,
  READY_FILE_FAILURE,
  UnendingReadyFileClientFake,
} from '../_fakes/database-maintenance/ready-file-client.fake';
import {
  FailedDatabaseMigrationClientFake,
  MIGRATION_FAILURE,
} from '../_fakes/database/database-migration-client.fake';
import {
  EARLIER_BACKUP_TIME,
  runDatabaseMaintenance,
  toFailedUpdateLine,
} from '../_fixtures/database-maintenance/database-maintenance-service';

const SAVED_BACKUP_LINE = {
  level: 'info',
  message: 'Saved the backup',
  details: { backupName: FAKE_BACKUP.name },
};
const SAVED_HOURLY_BACKUP_LINE = {
  level: 'info',
  message: 'Saved the backup',
  details: { backupName: HOURLY_BACKUP.name },
};
const MIGRATED_LINE = { level: 'info', message: 'Migrated the database', details: {} };
const FAILED_DELETION_LINE = {
  level: 'error',
  message: 'The deletion of expired backups failed',
  details: { error: DELETION_FAILURE },
};

const AFTER_ONE_HOUR = {
  backupAttemptCount: 2,
  backupTime: HOURLY_BACKUP.createdAt,
  migrationCount: 1,
  readyFileWriteCount: 1,
  hourWaitCount: 2,
};

describe('DatabaseMaintenanceService', () => {
  describe('when the start succeeds', () => {
    it('records the backup time, reports ready', async () => {
      const result = await runDatabaseMaintenance();
      expect(result).toEqual({
        backupAttemptCount: 1,
        backupTime: FAKE_BACKUP.createdAt,
        migrationCount: 1,
        readyFileWriteCount: 1,
        hourWaitCount: 1,
        logLines: [SAVED_BACKUP_LINE, MIGRATED_LINE],
      });
    });
  });

  describe('when the backup at the start fails and an hour passes', () => {
    it('applies no migration and does not retry', async () => {
      const backupService = new FailedBackupServiceFake();
      const result = await runDatabaseMaintenance({ backupService, passingHourCount: 1 });
      expect(result).toEqual({
        backupAttemptCount: 1,
        backupTime: EARLIER_BACKUP_TIME,
        migrationCount: 0,
        readyFileWriteCount: 0,
        hourWaitCount: 2,
        logLines: [toFailedUpdateLine(BACKUP_FAILURE)],
      });
    });
  });

  describe('when the migration at the start fails and an hour passes', () => {
    it('records no backup time, never retries', async () => {
      const databaseMigrationClient = new FailedDatabaseMigrationClientFake();
      const result = await runDatabaseMaintenance({
        databaseMigrationClient,
        passingHourCount: 1,
      });
      expect(result).toEqual({
        backupAttemptCount: 1,
        backupTime: EARLIER_BACKUP_TIME,
        migrationCount: 1,
        readyFileWriteCount: 0,
        hourWaitCount: 2,
        logLines: [SAVED_BACKUP_LINE, toFailedUpdateLine(MIGRATION_FAILURE)],
      });
    });
  });

  describe('when the ready file cannot be written and an hour passes', () => {
    it('logs the failure and backs up no more', async () => {
      const readyFileClient = new FailedReadyFileClientFake();
      const result = await runDatabaseMaintenance({ readyFileClient, passingHourCount: 1 });
      expect(result).toEqual({
        backupAttemptCount: 1,
        backupTime: FAKE_BACKUP.createdAt,
        migrationCount: 1,
        readyFileWriteCount: 0,
        hourWaitCount: 2,
        logLines: [SAVED_BACKUP_LINE, MIGRATED_LINE, toFailedUpdateLine(READY_FILE_FAILURE)],
      });
    });
  });

  describe('when the backup at the start never ends', () => {
    it('applies no migration and stays unready', async () => {
      const backupService = new UnendingBackupServiceFake();
      const result = await runDatabaseMaintenance({ backupService, passingHourCount: 1 });
      expect(result).toEqual({
        backupAttemptCount: 1,
        backupTime: EARLIER_BACKUP_TIME,
        migrationCount: 0,
        readyFileWriteCount: 0,
        hourWaitCount: 0,
        logLines: [],
      });
    });
  });

  describe('when the writing of the ready file never ends', () => {
    it('does not start the hourly backups', async () => {
      const readyFileClient = new UnendingReadyFileClientFake();
      const result = await runDatabaseMaintenance({ readyFileClient, passingHourCount: 1 });
      expect(result).toEqual({
        backupAttemptCount: 1,
        backupTime: FAKE_BACKUP.createdAt,
        migrationCount: 1,
        readyFileWriteCount: 0,
        hourWaitCount: 0,
        logLines: [SAVED_BACKUP_LINE, MIGRATED_LINE],
      });
    });
  });

  describe('when the start cannot delete expired backups', () => {
    it('reports ready and logs the failure', async () => {
      const backupService = new FailedDeletionBackupServiceFake();
      const result = await runDatabaseMaintenance({ backupService });
      expect(result).toEqual({
        backupAttemptCount: 1,
        backupTime: FAKE_BACKUP.createdAt,
        migrationCount: 1,
        readyFileWriteCount: 1,
        hourWaitCount: 1,
        logLines: [SAVED_BACKUP_LINE, MIGRATED_LINE, FAILED_DELETION_LINE],
      });
    });
  });

  describe('when the hourly backup fails', () => {
    it('logs the failure and waits again', async () => {
      const backupService = new SecondBackupFailsServiceFake();
      const result = await runDatabaseMaintenance({ backupService, passingHourCount: 1 });
      expect(result).toEqual({
        ...AFTER_ONE_HOUR,
        backupTime: FAKE_BACKUP.createdAt,
        logLines: [
          SAVED_BACKUP_LINE,
          MIGRATED_LINE,
          { level: 'error', message: 'The backup failed', details: { error: BACKUP_FAILURE } },
        ],
      });
    });
  });

  describe('when the hourly deletion of backups fails', () => {
    it('records the time and waits again', async () => {
      const backupService = new FailedDeletionBackupServiceFake();
      const result = await runDatabaseMaintenance({ backupService, passingHourCount: 1 });
      expect(result).toEqual({
        ...AFTER_ONE_HOUR,
        logLines: [
          SAVED_BACKUP_LINE,
          MIGRATED_LINE,
          FAILED_DELETION_LINE,
          SAVED_HOURLY_BACKUP_LINE,
          FAILED_DELETION_LINE,
        ],
      });
    });
  });

  describe('when an hour passes after the start', () => {
    it('writes another backup and records it', async () => {
      const result = await runDatabaseMaintenance({ passingHourCount: 1 });
      const logLines = [SAVED_BACKUP_LINE, MIGRATED_LINE, SAVED_HOURLY_BACKUP_LINE];
      expect(result).toEqual({ ...AFTER_ONE_HOUR, logLines });
    });
  });
});
