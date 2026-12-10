import { resolve } from 'node:path';

import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';

import { toMigrationUrl } from '../../../src/app.config';
import { DatabaseClient } from '../../../src/database/database.client';
import { DatabasePoolClient } from '../../../src/database/database-pool.client';
import { LoggerClientFake } from '../../_fakes/logging/logger-client.fake';
import { TestRowTableRepository } from '../../_repositories/test-row-table.repository';
import { toOwnerTestConfig } from '../server-config';
import type { DatabaseTestSettings } from './database.domain';

const MIGRATIONS_FOLDER = resolve(import.meta.dirname, '../../../drizzle');

export async function prepareTestDatabase(settings: DatabaseTestSettings): Promise<void> {
  await migrateTestDatabase(settings);
  await createTestRowTable(settings);
}

export async function migrateTestDatabase(settings: DatabaseTestSettings): Promise<void> {
  const migrationUrl = toMigrationUrl(settings);
  const ownerDatabase = drizzle({ connection: migrationUrl });

  try {
    await migrate(ownerDatabase, { migrationsFolder: MIGRATIONS_FOLDER });
  } finally {
    await ownerDatabase.$client.end();
  }
}

async function createTestRowTable(settings: DatabaseTestSettings): Promise<void> {
  const config = toOwnerTestConfig(settings);
  const loggerClient = new LoggerClientFake();
  const databasePoolClient = new DatabasePoolClient({ loggerClient });
  const databaseClient = new DatabaseClient({ config, databasePoolClient });
  const tableRepository = new TestRowTableRepository({ databaseClient });

  try {
    await tableRepository.createTable();
    await tableRepository.grantDataPermissions(settings.DATABASE_APP_USER);
  } finally {
    await databaseClient.close();
  }
}
