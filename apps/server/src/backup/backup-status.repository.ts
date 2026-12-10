import type { Database, RepositoryDatabaseClientInterface } from '../database/database.domain';
import type { BackupStatus, BackupStatusRepositoryInterface } from './backup.domain';
import { backupStatus } from './backup-status.schema';

export class BackupStatusRepository implements BackupStatusRepositoryInterface {
  private readonly database: Database;

  constructor({ databaseClient }: { databaseClient: RepositoryDatabaseClientInterface }) {
    this.database = databaseClient.database;
  }

  async upsertBackupTime(backedUpAt: Date): Promise<void> {
    await this.database
      .insert(backupStatus)
      .values({ backedUpAt })
      .onConflictDoUpdate({ target: backupStatus.id, set: { backedUpAt } });
  }

  async readBackupStatus(): Promise<BackupStatus> {
    const [status] = await this.database
      .select({ backedUpAt: backupStatus.backedUpAt })
      .from(backupStatus);
    return status ?? {};
  }
}
