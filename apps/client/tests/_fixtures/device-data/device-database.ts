import { readFileSync } from 'node:fs';
import { DatabaseSync, type SQLInputValue, type StatementSync } from 'node:sqlite';

import { drizzle } from 'drizzle-orm/expo-sqlite/driver';
import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import type { SQLiteDatabase } from 'expo-sqlite';

import journal from '../../../drizzle/meta/_journal.json';
import type { DeviceDatabase } from '../../../src/device-data/device-data.domain';

const migrationFolder = new URL('../../../drizzle/', import.meta.url);

export type StatementListener = (sql: string, rowCount: number, characters: number) => void;

export async function openDeviceDatabase(onStatement?: StatementListener): Promise<DeviceDatabase> {
  const database = createDeviceDatabase(onStatement);
  await migrateDeviceDatabase(database);
  return database;
}

export function createDeviceDatabase(onStatement?: StatementListener): DeviceDatabase {
  const sqlite = new DatabaseSync(':memory:');
  return drizzle(toExpoClient(sqlite, onStatement));
}

export async function migrateDeviceDatabase(
  database: DeviceDatabase,
  migrationCount = journal.entries.length
): Promise<void> {
  const entries = journal.entries.slice(0, migrationCount);
  const migrations = Object.fromEntries(entries.map(readMigration));
  await migrate(database, { journal: { ...journal, entries }, migrations });
}

function readMigration({ idx, tag }: { idx: number; tag: string }): [string, string] {
  const url = new URL(`${tag}.sql`, migrationFolder);
  const name = `m${String(idx).padStart(4, '0')}`;
  return [name, readFileSync(url, 'utf8')];
}

function toExpoClient(sqlite: DatabaseSync, onStatement?: StatementListener): SQLiteDatabase {
  const client = {
    prepareSync: (sql: string) =>
      toExpoStatement(sqlite.prepare(sql), rows =>
        onStatement?.(sql, rows.length, JSON.stringify(rows).length)
      ),
    execSync: (sql: string) => sqlite.exec(sql),
  };
  return client as unknown as SQLiteDatabase;
}

function toExpoStatement(statement: StatementSync, onStatement: (rows: unknown[]) => void) {
  return {
    executeSync(params: SQLInputValue[]) {
      statement.setReturnArrays(false);
      const isReader = statement.columns().length > 0;
      const rows = isReader ? statement.all(...params) : [];
      const result = isReader ? { changes: 0, lastInsertRowid: 0 } : statement.run(...params);
      onStatement(rows);
      return {
        changes: Number(result.changes),
        lastInsertRowId: Number(result.lastInsertRowid),
        getAllSync: () => rows,
        getFirstSync: () => rows[0] ?? null,
      };
    },
    executeForRawResultSync(params: SQLInputValue[]) {
      statement.setReturnArrays(true);
      const rows = statement.all(...params);
      onStatement(rows);
      return { getAllSync: () => rows };
    },
  };
}
