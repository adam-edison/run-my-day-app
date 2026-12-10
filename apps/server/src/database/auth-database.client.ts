import type { AppConfig } from '../app-config.domain';
import type { AuthDatabaseClientInterface, Database } from './database.domain';
import type { DatabasePoolClient } from './database-pool.client';

interface AuthDatabaseClientInput {
  config: AppConfig;
  databasePoolClient: DatabasePoolClient;
}

export class AuthDatabaseClient implements AuthDatabaseClientInterface {
  readonly database: Database;

  constructor({ config, databasePoolClient }: AuthDatabaseClientInput) {
    const { authUrl, timeoutMilliseconds } = config.database;
    this.database = databasePoolClient.openDatabase({ url: authUrl, timeoutMilliseconds });
  }

  async close(): Promise<void> {
    await this.database.$client.end();
  }
}
