import type { ClockClientInterface } from '../clock/clock.domain';
import type { LoggerClientInterface } from '../logging/logging.domain';
import { type BackupStatusRepositoryInterface, isBackupOverdue } from './backup.domain';
import { BackupOverdueError } from './backup.error';

const CHECK_INTERVAL_MILLISECONDS = 300_000;

interface BackupMonitorServiceInput {
  backupStatusRepository: BackupStatusRepositoryInterface;
  clockClient: ClockClientInterface;
  loggerClient: LoggerClientInterface;
}

export class BackupMonitorService {
  private readonly backupStatusRepository: BackupStatusRepositoryInterface;
  private readonly clockClient: ClockClientInterface;
  private readonly loggerClient: LoggerClientInterface;
  private reportedBackupTime?: number;

  constructor({ backupStatusRepository, clockClient, loggerClient }: BackupMonitorServiceInput) {
    this.backupStatusRepository = backupStatusRepository;
    this.clockClient = clockClient;
    this.loggerClient = loggerClient;
  }

  start(): void {
    void this.checkBackups();
    setInterval(() => void this.checkBackups(), CHECK_INTERVAL_MILLISECONDS).unref();
  }

  async checkBackups(): Promise<void> {
    try {
      await this.reportOverdueBackup();
    } catch (error) {
      this.loggerClient.error(error, 'The database backup check failed');
    }
  }

  private async reportOverdueBackup(): Promise<void> {
    const { backedUpAt } = await this.backupStatusRepository.readBackupStatus();

    if (backedUpAt === undefined) {
      return;
    }

    const now = this.clockClient.now();
    if (!isBackupOverdue(backedUpAt, now)) {
      return;
    }

    const timestamp = backedUpAt.getTime();
    if (timestamp === this.reportedBackupTime) {
      return;
    }

    this.reportedBackupTime = timestamp;
    this.loggerClient.error(
      new BackupOverdueError(),
      'No database backup has been recorded for more than 2 hours'
    );
  }
}
