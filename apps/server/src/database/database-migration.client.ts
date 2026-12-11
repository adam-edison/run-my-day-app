import { resolve } from 'node:path';

import { migrate } from 'drizzle-orm/node-postgres/migrator';

import type { DatabaseMaintenanceConfig } from '../app-config.domain';
import type {
  DatabaseHandle,
  DatabaseMigrationClientInterface,
  DatabasePoolClientInterface,
} from './database.domain';

interface DatabaseMigrationClientInput {
  config: {
    database: Pick<DatabaseMaintenanceConfig['database'], 'migrationUrl' | 'timeoutMilliseconds'>;
  };
  databasePoolClient: DatabasePoolClientInterface;
}

const MIGRATIONS_FOLDER = resolve(import.meta.dirname, '../../drizzle');

export class DatabaseMigrationClient implements DatabaseMigrationClientInterface {
  private readonly migrationUrl: string;
  private readonly timeoutMilliseconds: number;
  private readonly databasePoolClient: DatabasePoolClientInterface;

  constructor({ config, databasePoolClient }: DatabaseMigrationClientInput) {
    this.databasePoolClient = databasePoolClient;
    this.migrationUrl = config.database.migrationUrl;
    this.timeoutMilliseconds = config.database.timeoutMilliseconds;
  }

  async migrate(): Promise<void> {
    const handle = this.databasePoolClient.openDatabase({
      url: this.migrationUrl,
      timeoutMilliseconds: this.timeoutMilliseconds,
    });

    await this.migrateAndClose(handle);
  }

  private async migrateAndClose({ database, close }: DatabaseHandle): Promise<void> {
    try {
      await migrate(database, { migrationsFolder: MIGRATIONS_FOLDER });
    } finally {
      await close();
    }
  }
}
