import { describe, expect, it } from 'vitest';

import {
  FailedBackupServiceFake,
  FailedDeletionBackupServiceFake,
  UnendingBackupServiceFake,
} from '../_fakes/backup/backup-service.fake';
import {
  FailedReadyFileClientFake,
  UnendingReadyFileClientFake,
} from '../_fakes/database-maintenance/ready-file-client.fake';
import { FailedDatabaseMigrationClientFake } from '../_fakes/database/database-migration-client.fake';
import {
  runDatabaseMaintenance,
  toFailedUpdateLine,
  toSavedBackupLine,
} from '../_fixtures/database-maintenance/database-maintenance-service';

describe('DatabaseMaintenanceService', () => {
  describe('when the start succeeds', () => {
    it('records the backup time and reports ready', async () => {
      const result = await runDatabaseMaintenance();

      expect(result).toEqual({
        backupAttemptCount: 1,
        backupTime: new Date('2026-12-02T15:00:00Z'),
        migrationCount: 1,
        readyFileWriteCount: 1,
        hourWaitCount: 1,
        logLines: [
          toSavedBackupLine('2026-12-02T15-00-00.000Z'),
          { level: 'info', message: 'Migrated the database', details: {} },
        ],
      });
    });
  });

  describe('when the backup at the start fails and an hour passes', () => {
    it('applies no migration and does not retry', async () => {
      const backupService = new FailedBackupServiceFake();

      const result = await runDatabaseMaintenance({ backupService, passingHourCount: 1 });

      expect(result).toEqual({
        backupAttemptCount: 1,
        backupTime: new Date('2026-12-02T14:00:00Z'),
        migrationCount: 0,
        readyFileWriteCount: 0,
        hourWaitCount: 2,
        logLines: [toFailedUpdateLine(new Error('The backup folder is full'))],
      });
    });
  });

  describe('when the migration at the start fails and an hour passes', () => {
    it('keeps the previous backup time and never retries', async () => {
      const databaseMigrationClient = new FailedDatabaseMigrationClientFake();

      const result = await runDatabaseMaintenance({
        databaseMigrationClient,
        passingHourCount: 1,
      });

      expect(result).toEqual({
        backupAttemptCount: 1,
        backupTime: new Date('2026-12-02T14:00:00Z'),
        migrationCount: 1,
        readyFileWriteCount: 0,
        hourWaitCount: 2,
        logLines: [
          toSavedBackupLine('2026-12-02T15-00-00.000Z'),
          toFailedUpdateLine(new Error('The migration failed')),
        ],
      });
    });
  });

  describe('when the ready file cannot be written and an hour passes', () => {
    it('logs the failure and backs up no more', async () => {
      const readyFileClient = new FailedReadyFileClientFake();

      const result = await runDatabaseMaintenance({ readyFileClient, passingHourCount: 1 });

      expect(result).toEqual({
        backupAttemptCount: 1,
        backupTime: new Date('2026-12-02T15:00:00Z'),
        migrationCount: 1,
        readyFileWriteCount: 0,
        hourWaitCount: 2,
        logLines: [
          toSavedBackupLine('2026-12-02T15-00-00.000Z'),
          { level: 'info', message: 'Migrated the database', details: {} },
          toFailedUpdateLine(new Error('The ready file folder is missing')),
        ],
      });
    });
  });

  describe('when the backup at the start never ends', () => {
    it('applies no migration and stays unready', async () => {
      const backupService = new UnendingBackupServiceFake();

      const result = await runDatabaseMaintenance({ backupService, passingHourCount: 1 });

      expect(result).toEqual({
        backupAttemptCount: 1,
        backupTime: new Date('2026-12-02T14:00:00Z'),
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
        backupTime: new Date('2026-12-02T15:00:00Z'),
        migrationCount: 1,
        readyFileWriteCount: 0,
        hourWaitCount: 0,
        logLines: [
          toSavedBackupLine('2026-12-02T15-00-00.000Z'),
          { level: 'info', message: 'Migrated the database', details: {} },
        ],
      });
    });
  });

  describe('when the start cannot delete expired backups', () => {
    it('reports ready and logs the failure', async () => {
      const backupService = new FailedDeletionBackupServiceFake();

      const result = await runDatabaseMaintenance({ backupService });

      expect(result).toEqual({
        backupAttemptCount: 1,
        backupTime: new Date('2026-12-02T15:00:00Z'),
        migrationCount: 1,
        readyFileWriteCount: 1,
        hourWaitCount: 1,
        logLines: [
          toSavedBackupLine('2026-12-02T15-00-00.000Z'),
          { level: 'info', message: 'Migrated the database', details: {} },
          {
            level: 'error',
            message: 'The deletion of expired backups failed',
            details: { error: new Error('The backup folder is read-only') },
          },
        ],
      });
    });
  });
});
