import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { Pool } from 'pg';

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
  const url = new URL('postgres://localhost');
  url.hostname = connection.host;
  url.port = String(connection.port);
  url.username = encodeURIComponent(connection.user);
  url.password = encodeURIComponent(connection.password);
  url.pathname = `/${encodeURIComponent(connection.name)}`;
  return url.toString();
}
