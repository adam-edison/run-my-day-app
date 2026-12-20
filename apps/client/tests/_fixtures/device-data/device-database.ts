import { readFileSync } from 'node:fs';
import { DatabaseSync, type SQLInputValue, type StatementSync } from 'node:sqlite';

import { drizzle } from 'drizzle-orm/expo-sqlite/driver';
import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import type { SQLiteDatabase } from 'expo-sqlite';

import journal from '../../../drizzle/meta/_journal.json';
import type { DeviceDatabase } from '../../../src/device-data/device-data.domain';

const migrationUrl = new URL('../../../drizzle/0000_device_data.sql', import.meta.url);

export async function openDeviceDatabase(onStatement?: () => void): Promise<DeviceDatabase> {
  const sqlite = new DatabaseSync(':memory:');
  const database = drizzle(toExpoClient(sqlite, onStatement));
  const m0000 = readFileSync(migrationUrl, 'utf8');
  await migrate(database, { journal, migrations: { m0000 } });
  return database;
}

function toExpoClient(sqlite: DatabaseSync, onStatement?: () => void): SQLiteDatabase {
  const client = {
    prepareSync: (sql: string) => toExpoStatement(sqlite.prepare(sql), onStatement),
    execSync: (sql: string) => sqlite.exec(sql),
  };
  return client as unknown as SQLiteDatabase;
}

function toExpoStatement(statement: StatementSync, onStatement?: () => void) {
  return {
    executeSync(params: SQLInputValue[]) {
      onStatement?.();
      statement.setReturnArrays(false);
      const isReader = statement.columns().length > 0;
      const rows = isReader ? statement.all(...params) : [];
      const result = isReader ? { changes: 0, lastInsertRowid: 0 } : statement.run(...params);
      return {
        changes: Number(result.changes),
        lastInsertRowId: Number(result.lastInsertRowid),
        getAllSync: () => rows,
        getFirstSync: () => rows[0] ?? null,
      };
    },
    executeForRawResultSync(params: SQLInputValue[]) {
      onStatement?.();
      statement.setReturnArrays(true);
      const rows = statement.all(...params);
      return { getAllSync: () => rows };
    },
  };
}
