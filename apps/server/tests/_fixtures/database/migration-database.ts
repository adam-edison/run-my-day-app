import { randomUUID } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { inject, onTestFinished } from 'vitest';

import { toMigrationUrl } from '../../../src/app.config';
import { DatabasePoolClient } from '../../../src/database/database-pool.client';
import { LoggerClientFake } from '../../_fakes/logging/logger-client.fake';
import { TestDatabaseRepository } from '../../_repositories/test-database.repository';
import { toDatabaseTestConfig } from '../server-config';
import { createFolderWithFiles } from '../temp-folder';
import type { DatabaseTestSettings } from './database.domain';
import { changeAsOwner } from './owner-database';

const MIGRATIONS_FOLDER = resolve(import.meta.dirname, '../../../drizzle');
export const MIGRATION_NAMES = readdirSync(MIGRATIONS_FOLDER).sort();

export async function createEmptyTestDatabase(): Promise<DatabaseTestSettings> {
  const sharedSettings = inject('databaseSettings');
  const databaseName = `migration_${randomUUID().replaceAll('-', '')}`;

  await runOnSharedDatabase(sharedSettings, databases => databases.createDatabase(databaseName));
  onTestFinished(() =>
    runOnSharedDatabase(sharedSettings, databases => databases.dropDatabase(databaseName))
  );

  return { ...sharedSettings, DATABASE_NAME: databaseName };
}

export async function migrateBefore(
  settings: DatabaseTestSettings,
  firstSkippedName: string
): Promise<void> {
  const firstSkippedIndex = MIGRATION_NAMES.indexOf(firstSkippedName);

  if (firstSkippedIndex === -1) {
    throw new Error(`No migration is named ${firstSkippedName}`);
  }

  const names = MIGRATION_NAMES.slice(0, firstSkippedIndex);
  const folder = createFolderWithFiles(Object.fromEntries(names.map(readMigration)));

  await migrateFromFolder(settings, folder);
}

function readMigration(name: string): [string, string] {
  const path = join(name, 'migration.sql');
  return [path, readFileSync(join(MIGRATIONS_FOLDER, path), 'utf8')];
}

async function migrateFromFolder(settings: DatabaseTestSettings, folder: string): Promise<void> {
  const { timeoutMilliseconds } = toDatabaseTestConfig(settings).database;
  const databasePoolClient = new DatabasePoolClient({ loggerClient: new LoggerClientFake() });
  const url = toMigrationUrl(settings);
  const { database, close } = databasePoolClient.openDatabase({ url, timeoutMilliseconds });

  try {
    await migrate(database, { migrationsFolder: folder });
  } finally {
    await close();
  }
}

async function runOnSharedDatabase(
  settings: DatabaseTestSettings,
  run: (databases: TestDatabaseRepository) => Promise<void>
): Promise<void> {
  await changeAsOwner(settings, database =>
    run(new TestDatabaseRepository({ databaseClient: { database } }))
  );
}
