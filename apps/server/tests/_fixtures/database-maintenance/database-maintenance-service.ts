import { setImmediate as finishPendingSteps } from 'node:timers/promises';

import type { BackupServiceInterface } from '../../../src/backup/backup.domain';
import type { ReadyFileClientInterface } from '../../../src/database-maintenance/database-maintenance.domain';
import { DatabaseMaintenanceService } from '../../../src/database-maintenance/database-maintenance.service';
import type { DatabaseReadinessClientInterface } from '../../../src/database/database.domain';
import { BackupServiceFake, FAKE_BACKUP } from '../../_fakes/backup/backup-service.fake';
import { BackupStatusRepositoryFake } from '../../_fakes/backup/backup-status-repository.fake';
import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { ReadyFileClientFake } from '../../_fakes/database-maintenance/ready-file-client.fake';
import { DatabaseMigrationClientFake } from '../../_fakes/database/database-migration-client.fake';
import { DatabaseReadinessClientFake } from '../../_fakes/database/database-readiness-client.fake';
import { LoggerClientFake } from '../../_fakes/logging/logger-client.fake';
import type { LoggedLine } from '../../_fakes/logging/logging.domain';

export const EARLIER_BACKUP_TIME = new Date('2026-12-02T14:00:00Z');

export interface DatabaseMaintenanceRun {
  databaseReadinessClient?: DatabaseReadinessClientInterface & { checkCount: number };
  backupService?: BackupServiceInterface & { backupAttemptCount: number };
  databaseMigrationClient?: DatabaseMigrationClientFake;
  readyFileClient?: ReadyFileClientInterface & { writeCount: number };
  passingHourCount?: number;
}

export interface DatabaseMaintenanceResult {
  backupAttemptCount: number;
  backupTime: Date | undefined;
  migrationCount: number;
  readyFileWriteCount: number;
  hourWaitCount: number;
  logLines: LoggedLine[];
}

export interface DatabaseWaitResult {
  checkCount: number;
  waitedMilliseconds: number;
  backupAttemptCount: number;
  readyFileWriteCount: number;
  logLines: LoggedLine[];
}

export function toFailedUpdateLine(error: Error): LoggedLine {
  const message =
    'The database update failed. Fix the cause, then run docker compose down, ' +
    'and then docker compose up --detach --wait';
  return { level: 'error', message, details: { error } };
}

export async function runDatabaseMaintenance(
  run: DatabaseMaintenanceRun = {}
): Promise<DatabaseMaintenanceResult> {
  const { result } = await startDatabaseMaintenance(run);
  return result;
}

export async function runDatabaseWait(
  databaseReadinessClient: DatabaseReadinessClientInterface & { checkCount: number }
): Promise<DatabaseWaitResult> {
  const { result, clockClient } = await startDatabaseMaintenance({ databaseReadinessClient });
  const waitedMilliseconds = clockClient.currentTime.getTime() - FAKE_BACKUP.createdAt.getTime();
  return {
    checkCount: databaseReadinessClient.checkCount,
    waitedMilliseconds,
    backupAttemptCount: result.backupAttemptCount,
    readyFileWriteCount: result.readyFileWriteCount,
    logLines: result.logLines,
  };
}

async function startDatabaseMaintenance({
  databaseReadinessClient = new DatabaseReadinessClientFake(),
  backupService = new BackupServiceFake(),
  databaseMigrationClient = new DatabaseMigrationClientFake(),
  readyFileClient = new ReadyFileClientFake(),
  passingHourCount = 0,
}: DatabaseMaintenanceRun) {
  const backupStatusRepository = new BackupStatusRepositoryFake();
  backupStatusRepository.backupTime = EARLIER_BACKUP_TIME;
  const clockClient = new ClockClientFake(FAKE_BACKUP.createdAt, passingHourCount);
  const loggerClient = new LoggerClientFake();
  const databaseMaintenanceService = new DatabaseMaintenanceService({
    databaseReadinessClient,
    backupService,
    backupStatusRepository,
    databaseMigrationClient,
    readyFileClient,
    clockClient,
    loggerClient,
  });
  void databaseMaintenanceService.maintainDatabase();
  await finishPendingSteps();
  const { backedUpAt: backupTime } = await backupStatusRepository.readBackupStatus();
  const result = {
    backupAttemptCount: backupService.backupAttemptCount,
    backupTime,
    migrationCount: databaseMigrationClient.migrationCount,
    readyFileWriteCount: readyFileClient.writeCount,
    hourWaitCount: clockClient.hourWaitCount,
    logLines: loggerClient.lines,
  };
  return { result, clockClient };
}
