import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { Pool } from 'pg';

const MIGRATION_AUTH_ROLE_SETTING = 'migration.auth_role';

export type Database = NodePgDatabase & { $client: Pool };

export type DatabaseTransaction = Parameters<Parameters<Database['transaction']>[0]>[0];

export interface OpenDatabaseInput {
  url: string;
  timeoutMilliseconds: number;
}

export interface ConnectedRole extends Record<string, unknown> {
  role_name: string;
  is_superuser: boolean;
  can_bypass_row_security: boolean;
}

export interface UserTransaction<Result> {
  userId: string;
  run: (transaction: DatabaseTransaction) => Promise<Result>;
}

export interface RepositoryDatabaseClientInterface {
  readonly database: Database;
}

export interface AuthDatabaseClientInterface extends RepositoryDatabaseClientInterface {
  close(): Promise<void>;
}

export interface DatabaseClientInterface extends RepositoryDatabaseClientInterface {
  checkAppRole(): Promise<void>;
  runAsUser<Result>(userTransaction: UserTransaction<Result>): Promise<Result>;
  close(): Promise<void>;
}

export interface DatabaseConnection {
  host: string;
  port: number;
  name: string;
  user: string;
  password: string;
}

export function createDatabaseUrl(connection: DatabaseConnection): string {
  const url = toDatabaseUrl(connection);
  return url.toString();
}

export function createMigrationDatabaseUrl(
  connection: DatabaseConnection,
  authUser: string
): string {
  const url = toDatabaseUrl(connection);
  url.searchParams.set('options', `-c ${MIGRATION_AUTH_ROLE_SETTING}=${authUser}`);
  return url.toString();
}

function toDatabaseUrl(connection: DatabaseConnection): URL {
  const url = new URL('postgres://localhost');
  url.hostname = connection.host;
  url.port = String(connection.port);
  url.username = encodeURIComponent(connection.user);
  url.password = encodeURIComponent(connection.password);
  url.pathname = `/${encodeURIComponent(connection.name)}`;
  return url;
}
