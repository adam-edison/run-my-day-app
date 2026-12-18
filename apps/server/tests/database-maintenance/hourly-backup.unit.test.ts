import { describe, expect, it } from 'vitest';

import {
  FailedDeletionBackupServiceFake,
  SecondBackupFailsServiceFake,
} from '../_fakes/backup/backup-service.fake';
import { ImageSweepServiceFake } from '../_fakes/image-storage/image-sweep-service.fake';
import {
  runDatabaseMaintenance,
  toSavedBackupLine,
} from '../_fixtures/database-maintenance/database-maintenance-service';

describe('hourly database backups', () => {
  describe('when the hourly backup fails', () => {
    it('logs the failure and waits again', async () => {
      const backupService = new SecondBackupFailsServiceFake();

      const result = await runDatabaseMaintenance({ backupService, passingHourCount: 1 });

      expect(result).toEqual({
        backupAttemptCount: 2,
        backupTime: new Date('2026-12-02T15:00:00Z'),
        migrationCount: 1,
        readyFileWriteCount: 1,
        hourWaitCount: 2,
        logLines: [
          toSavedBackupLine('2026-12-02T15-00-00.000Z'),
          { level: 'info', message: 'Migrated the database', details: {} },
          {
            level: 'error',
            message: 'The backup failed',
            details: { error: new Error('The backup folder is full') },
          },
        ],
      });
    });
  });

  describe('when the hourly deletion of backups fails', () => {
    it('records the time and waits again', async () => {
      const backupService = new FailedDeletionBackupServiceFake();

      const result = await runDatabaseMaintenance({ backupService, passingHourCount: 1 });

      expect(result).toEqual({
        backupAttemptCount: 2,
        backupTime: new Date('2026-12-02T16:00:00Z'),
        migrationCount: 1,
        readyFileWriteCount: 1,
        hourWaitCount: 2,
        logLines: [
          toSavedBackupLine('2026-12-02T15-00-00.000Z'),
          { level: 'info', message: 'Migrated the database', details: {} },
          {
            level: 'error',
            message: 'The deletion of expired backups failed',
            details: { error: new Error('The backup folder is read-only') },
          },
          toSavedBackupLine('2026-12-02T16-00-00.000Z'),
          {
            level: 'error',
            message: 'The deletion of expired backups failed',
            details: { error: new Error('The backup folder is read-only') },
          },
        ],
      });
    });
  });

  describe('when an hour passes after the start', () => {
    it('writes another backup and records it', async () => {
      const result = await runDatabaseMaintenance({ passingHourCount: 1 });
      const logLines = [
        toSavedBackupLine('2026-12-02T15-00-00.000Z'),
        { level: 'info', message: 'Migrated the database', details: {} },
        toSavedBackupLine('2026-12-02T16-00-00.000Z'),
      ];

      expect(result).toEqual({
        backupAttemptCount: 2,
        backupTime: new Date('2026-12-02T16:00:00Z'),
        migrationCount: 1,
        readyFileWriteCount: 1,
        hourWaitCount: 2,
        logLines,
      });
    });
  });

  describe('when the hourly run deletes unused images', () => {
    it('logs how many images it deleted', async () => {
      const imageSweepService = new ImageSweepServiceFake(2);

      const result = await runDatabaseMaintenance({ imageSweepService, passingHourCount: 1 });

      expect(result.logLines).toContainEqual({
        level: 'info',
        message: 'Deleted the unused images',
        details: { deletedCount: 2 },
      });
    });
  });
});
