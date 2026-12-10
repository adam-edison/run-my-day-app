import { resolve } from 'node:path';

import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';

import type { DatabaseMaintenanceConfig } from '../app-config.domain';
import type { DatabaseMigrationClientInterface } from './database.domain';

const MIGRATIONS_FOLDER = resolve(import.meta.dirname, '../../drizzle');

export class DatabaseMigrationClient implements DatabaseMigrationClientInterface {
  private readonly migrationUrl: string;
  private readonly timeoutMilliseconds: number;

  constructor({ config }: { config: DatabaseMaintenanceConfig }) {
    this.migrationUrl = config.database.migrationUrl;
    this.timeoutMilliseconds = config.database.timeoutMilliseconds;
  }

  async migrate(): Promise<void> {
    const ownerDatabase = drizzle({
      connection: {
        connectionString: this.migrationUrl,
        connectionTimeoutMillis: this.timeoutMilliseconds,
        statement_timeout: this.timeoutMilliseconds,
      },
    });

    try {
      await migrate(ownerDatabase, { migrationsFolder: MIGRATIONS_FOLDER });
    } finally {
      await ownerDatabase.$client.end();
    }
  }
}
