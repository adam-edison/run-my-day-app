import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { inject, onTestFinished } from 'vitest';

import { toMigrationUrl } from '../../../src/app.config';
import { DatabaseClient } from '../../../src/database/database.client';
import { DatabasePoolClient } from '../../../src/database/database-pool.client';
import { LoggerClientFake } from '../../_fakes/logging/logger-client.fake';
import { TestDatabaseRepository } from '../../_repositories/test-database.repository';
import { toDatabaseTestConfig, toOwnerTestConfig } from '../server-config';
import { createFolderWithFiles } from '../temp-folder';
import type { DatabaseTestSettings, MigrationJournal } from './database.domain';

const MIGRATIONS_FOLDER = resolve(import.meta.dirname, '../../../drizzle');
const JOURNAL_PATH = 'meta/_journal.json';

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
  firstSkippedTag: string
): Promise<void> {
  const journalText = readFileSync(join(MIGRATIONS_FOLDER, JOURNAL_PATH), 'utf8');
  const journal = JSON.parse(journalText) as MigrationJournal;
  const firstSkippedIndex = journal.entries.findIndex(entry => entry.tag === firstSkippedTag);
  const entries = journal.entries.slice(0, firstSkippedIndex);
  const migrationFiles = entries.map(entry => {
    const fileName = `${entry.tag}.sql`;
    const content = readFileSync(join(MIGRATIONS_FOLDER, fileName), 'utf8');
    return [fileName, content];
  });
  const folder = createFolderWithFiles({
    [JOURNAL_PATH]: JSON.stringify({ ...journal, entries }),
    ...Object.fromEntries(migrationFiles),
  });

  await migrateFromFolder(settings, folder);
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
  const config = toOwnerTestConfig(settings);
  const databasePoolClient = new DatabasePoolClient({ loggerClient: new LoggerClientFake() });
  const databaseClient = new DatabaseClient({ config, databasePoolClient });

  try {
    await run(new TestDatabaseRepository({ databaseClient }));
  } finally {
    await databaseClient.close();
  }
}
