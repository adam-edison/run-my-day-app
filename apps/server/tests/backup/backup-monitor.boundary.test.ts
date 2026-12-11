import { describe, expect, it } from 'vitest';

import { BackupMonitorService } from '../../src/backup/backup-monitor.service';
import { BackupStatusRepository } from '../../src/backup/backup-status.repository';
import { BackupOverdueError } from '../../src/backup/backup.error';
import { ClockClientFake } from '../_fakes/clock/clock-client.fake';
import { LoggerClientFake } from '../_fakes/logging/logger-client.fake';
import {
  createAppDatabaseClient,
  createOwnerDatabaseClient,
} from '../_fixtures/database/test-database';

describe('backup monitoring', () => {
  it('logs one error after the recorded backup becomes more than two hours old', async () => {
    const owner = new BackupStatusRepository({ databaseClient: createOwnerDatabaseClient() });
    const app = new BackupStatusRepository({ databaseClient: createAppDatabaseClient() });
    const clockClient = new ClockClientFake(new Date('2026-12-10T16:00:00Z'));
    const loggerClient = new LoggerClientFake();
    const monitor = new BackupMonitorService({
      backupStatusRepository: app,
      clockClient,
      loggerClient,
    });
    await owner.upsertBackupTime(new Date('2026-12-10T14:00:00Z'));

    await monitor.checkBackups();

    expect(loggerClient.lines).toEqual([]);

    clockClient.currentTime = new Date('2026-12-10T16:00:00.001Z');
    await monitor.checkBackups();
    await monitor.checkBackups();

    expect(loggerClient.lines).toEqual([
      {
        level: 'error',
        message: 'No database backup has been recorded for more than 2 hours',
        details: { error: expect.any(BackupOverdueError) },
      },
    ]);
  });

  it('refuses to let the app login change the backup time', async () => {
    const repository = new BackupStatusRepository({ databaseClient: createAppDatabaseClient() });

    await expect(
      repository.upsertBackupTime(new Date('2026-12-10T14:00:00Z'))
    ).rejects.toMatchObject({
      cause: { code: '42501' },
    });
  });
});
