import type { Database, RepositoryDatabaseClientInterface } from '../database/database.domain';
import { taskImage } from '../task-image/task-image.schema';
import type { StoredImageKeyRepositoryInterface } from './image-storage.domain';

export class StoredImageKeyRepository implements StoredImageKeyRepositoryInterface {
  private readonly database: Database;

  constructor({ databaseClient }: { databaseClient: RepositoryDatabaseClientInterface }) {
    this.database = databaseClient.database;
  }

  async listStorageKeys(): Promise<string[]> {
    const rows = await this.database.select({ storageKey: taskImage.storageKey }).from(taskImage);
    return rows.map(({ storageKey }) => storageKey);
  }
}
