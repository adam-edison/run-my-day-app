import { DatabaseMigrationClient } from '../../../src/database/database-migration.client';
import { toMigrationUrl } from '../../../src/app.config';
import { DatabaseClient } from '../../../src/database/database.client';
import { DatabasePoolClient } from '../../../src/database/database-pool.client';
import { LoggerClientFake } from '../../_fakes/logging/logger-client.fake';
import { TestRowTableRepository } from '../../_repositories/test-row-table.repository';
import { toDatabaseTestConfig, toOwnerTestConfig } from '../server-config';
import type { DatabaseTestSettings } from './database.domain';

export async function prepareTestDatabase(settings: DatabaseTestSettings): Promise<void> {
  await migrateTestDatabase(settings);
  await createTestRowTable(settings);
}

export function migrateTestDatabase(settings: DatabaseTestSettings): Promise<void> {
  const migrationUrl = toMigrationUrl(settings);
  const { timeoutMilliseconds } = toDatabaseTestConfig(settings).database;
  const databasePoolClient = new DatabasePoolClient({ loggerClient: new LoggerClientFake() });
  const config = { database: { migrationUrl, timeoutMilliseconds } };
  const migrationClient = new DatabaseMigrationClient({ config, databasePoolClient });
  return migrationClient.migrate();
}

async function createTestRowTable(settings: DatabaseTestSettings): Promise<void> {
  const config = toOwnerTestConfig(settings);
  const loggerClient = new LoggerClientFake();
  const databasePoolClient = new DatabasePoolClient({ loggerClient });
  const databaseClient = new DatabaseClient({ config, databasePoolClient });
  const tableRepository = new TestRowTableRepository({ databaseClient });

  await createTableAndClose(databaseClient, tableRepository, settings.DATABASE_APP_USER);
}

async function createTableAndClose(
  databaseClient: DatabaseClient,
  tableRepository: TestRowTableRepository,
  appUser: string
): Promise<void> {
  try {
    await tableRepository.createTable();
    await tableRepository.grantDataPermissions(appUser);
  } finally {
    await databaseClient.close();
  }
}
