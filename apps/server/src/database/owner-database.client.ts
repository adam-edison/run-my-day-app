import type { DatabaseMaintenanceConfig } from '../app-config.domain';
import {
  createDatabaseUrl,
  type Database,
  type RepositoryDatabaseClientInterface,
} from './database.domain';
import type { DatabasePoolClient } from './database-pool.client';

interface OwnerDatabaseClientInput {
  config: DatabaseMaintenanceConfig;
  databasePoolClient: DatabasePoolClient;
}

export class OwnerDatabaseClient implements RepositoryDatabaseClientInterface {
  readonly database: Database;

  constructor({ config, databasePoolClient }: OwnerDatabaseClientInput) {
    const url = createDatabaseUrl(config.database.owner);
    const { timeoutMilliseconds } = config.database;
    this.database = databasePoolClient.openDatabase({
      url,
      timeoutMilliseconds,
    });
  }

  async close(): Promise<void> {
    await this.database.$client.end();
  }
}
