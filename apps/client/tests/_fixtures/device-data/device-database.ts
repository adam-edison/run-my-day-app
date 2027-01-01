import { readdirSync, readFileSync } from 'node:fs';
import { DatabaseSync, type SQLInputValue, type StatementSync } from 'node:sqlite';

import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/expo-sqlite/driver';
import type { SQLiteDatabase } from 'expo-sqlite';

import type { DeviceDatabase } from '../../../src/device-data/device-data.domain';
import { updateDeviceDatabase } from '../../../src/device-data/device-database.helpers';

const migrationsFolder = new URL('../../../drizzle/', import.meta.url);
export const migrationNames = readdirSync(migrationsFolder)
  .filter(name => /^\d{14}_/.test(name))
  .sort();

export type StatementListener = (sql: string, rowCount: number, characters: number) => void;

let migratedDatabase: Promise<Uint8Array> | null = null;

export async function openDeviceDatabase(onStatement?: StatementListener): Promise<DeviceDatabase> {
  migratedDatabase ??= createMigratedDatabase();
  const content = await migratedDatabase;
  const sqlite = new DatabaseSync(':memory:');
  sqlite.deserialize(content);
  return drizzle(toExpoClient(sqlite, onStatement));
}

export function createDeviceDatabase(): DeviceDatabase {
  const sqlite = new DatabaseSync(':memory:');
  return drizzle(toExpoClient(sqlite));
}

export async function migrateDeviceDatabase(
  database: DeviceDatabase,
  migrationCount = migrationNames.length
): Promise<void> {
  const names = migrationNames.slice(0, migrationCount);
  const migrations = Object.fromEntries(names.map(readMigration));
  await updateDeviceDatabase(database, { migrations });
}

export function giveMigrationListOfDrizzle045(database: DeviceDatabase): void {
  database.run(sql`alter table __drizzle_migrations drop column name`);
  database.run(sql`alter table __drizzle_migrations drop column applied_at`);
  database.run(sql`update __drizzle_migrations set created_at = 1798475444223
    where created_at = 1798475444000`);
  database.run(sql`update __drizzle_migrations set created_at = 1798475444224
    where created_at = 1798475445000`);
}

export function readMigrationList(database: DeviceDatabase): string[] {
  const rows = database.all<{ name: string }>(
    sql`select name from __drizzle_migrations order by name`
  );
  return rows.map(row => row.name);
}

async function createMigratedDatabase(): Promise<Uint8Array> {
  const sqlite = new DatabaseSync(':memory:');
  const database = drizzle(toExpoClient(sqlite));
  await migrateDeviceDatabase(database);
  return sqlite.serialize();
}

function readMigration(name: string): [string, string] {
  const url = new URL(`${name}/migration.sql`, migrationsFolder);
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
      return { getAllSync: () => rows, getFirstSync: () => rows[0] ?? null };
    },
    finalizeSync: () => undefined,
  };
}
