import type {
  BackupServiceInterface,
  BackupStatusRepositoryInterface,
} from '../backup/backup.domain';
import type { MaintenanceClockClientInterface } from '../clock/clock.domain';
import type {
  DatabaseMigrationClientInterface,
  DatabaseReadinessClientInterface,
} from '../database/database.domain';
import type { ImageSweepServiceInterface } from '../image-storage/image-storage.domain';
import type { LoggerClientInterface } from '../logging/logging.domain';
import type { ReadyFileClientInterface } from './database-maintenance.domain';

const DATABASE_WAIT_LIMIT_MILLISECONDS = 300_000;
const DATABASE_CHECK_INTERVAL_MILLISECONDS = 2000;

interface DatabaseMaintenanceServiceInput {
  databaseReadinessClient: DatabaseReadinessClientInterface;
  backupService: BackupServiceInterface;
  backupStatusRepository: BackupStatusRepositoryInterface;
  imageSweepService: ImageSweepServiceInterface;
  databaseMigrationClient: DatabaseMigrationClientInterface;
  readyFileClient: ReadyFileClientInterface;
  clockClient: MaintenanceClockClientInterface;
  loggerClient: LoggerClientInterface;
}

export class DatabaseMaintenanceService {
  private readonly databaseReadinessClient: DatabaseReadinessClientInterface;
  private readonly backupService: BackupServiceInterface;
  private readonly backupStatusRepository: BackupStatusRepositoryInterface;
  private readonly imageSweepService: ImageSweepServiceInterface;
  private readonly databaseMigrationClient: DatabaseMigrationClientInterface;
  private readonly readyFileClient: ReadyFileClientInterface;
  private readonly clockClient: MaintenanceClockClientInterface;
  private readonly loggerClient: LoggerClientInterface;

  constructor(input: DatabaseMaintenanceServiceInput) {
    this.databaseReadinessClient = input.databaseReadinessClient;
    this.backupService = input.backupService;
    this.backupStatusRepository = input.backupStatusRepository;
    this.imageSweepService = input.imageSweepService;
    this.databaseMigrationClient = input.databaseMigrationClient;
    this.readyFileClient = input.readyFileClient;
    this.clockClient = input.clockClient;
    this.loggerClient = input.loggerClient;
  }

  async maintainDatabase(): Promise<never> {
    await this.startDatabase();

    for (;;) {
      await this.backUpAtNextHour();
    }
  }

  private async startDatabase(): Promise<void> {
    try {
      await this.waitForDatabase();
      await this.updateDatabase();

      await this.readyFileClient.writeReadyFile();
    } catch (error) {
      await this.toFailedStartup(error);
    }
  }

  private toFailedStartup(error: unknown): Promise<never> {
    this.loggerClient.error(error, 'The database update failed', {
      remedy: 'Fix the cause, run docker compose down, then docker compose up --detach --wait.',
    });

    return this.waitWithoutRetrying();
  }

  private async waitForDatabase(): Promise<void> {
    const startedAt = this.clockClient.now();
    const deadline = startedAt.getTime() + DATABASE_WAIT_LIMIT_MILLISECONDS;

    if (this.isDatabaseReady(deadline)) {
      return;
    }

    this.loggerClient.info('Waiting for the database');

    do {
      await this.clockClient.waitForMilliseconds(DATABASE_CHECK_INTERVAL_MILLISECONDS);
    } while (!this.isDatabaseReady(deadline));
  }

  private isDatabaseReady(deadline: number): boolean {
    try {
      this.databaseReadinessClient.checkAcceptingConnections();
      return true;
    } catch (error) {
      return this.isDatabaseReadyAfterFailure(error, deadline);
    }
  }

  private isDatabaseReadyAfterFailure(error: unknown, deadline: number): false {
    const now = this.clockClient.now();

    if (now.getTime() < deadline) {
      return false;
    }

    throw error;
  }

  private async waitWithoutRetrying(): Promise<never> {
    for (;;) {
      await this.clockClient.waitForNextHour();
    }
  }

  private async updateDatabase(): Promise<void> {
    const backup = await this.backupService.createCheckedBackup();
    this.loggerClient.info('Saved the backup', { backupName: backup.name });

    await this.databaseMigrationClient.migrate();
    this.loggerClient.info('Migrated the database');

    await this.backupStatusRepository.upsertBackupTime(backup.createdAt);
    await this.deleteExpiredBackups();
  }

  private async backUpAtNextHour(): Promise<void> {
    await this.clockClient.waitForNextHour();
    await this.createRecordedBackup();
    await this.deleteExpiredBackups();
    await this.deleteUnusedImages();
  }

  private async deleteUnusedImages(): Promise<void> {
    try {
      const deletedCount = await this.imageSweepService.deleteUnusedImages();

      if (deletedCount > 0) {
        this.loggerClient.info('Deleted the unused images', { deletedCount });
      }
    } catch (error) {
      this.loggerClient.error(error, 'The deletion of unused images failed');
    }
  }

  private async createRecordedBackup(): Promise<void> {
    try {
      const backup = await this.backupService.createCheckedBackup();
      await this.backupStatusRepository.upsertBackupTime(backup.createdAt);
      this.loggerClient.info('Saved the backup', { backupName: backup.name });
    } catch (error) {
      this.loggerClient.error(error, 'The backup failed');
    }
  }

  private async deleteExpiredBackups(): Promise<void> {
    try {
      await this.backupService.deleteExpiredBackups();
    } catch (error) {
      this.loggerClient.error(error, 'The deletion of expired backups failed');
    }
  }
}
