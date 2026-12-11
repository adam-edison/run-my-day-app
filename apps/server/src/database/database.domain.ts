import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

const MIGRATION_APP_ROLE_SETTING = 'migration.app_role';
const MIGRATION_AUTH_ROLE_SETTING = 'migration.auth_role';

export type Database = NodePgDatabase;

export type DatabaseTransaction = Parameters<Parameters<Database['transaction']>[0]>[0];

export interface MigrationRoles {
  appUser: string;
  authUser: string;
}

export interface DatabaseMigrationClientInterface {
  migrate(): Promise<void>;
}

export interface DatabaseReadinessClientInterface {
  checkAcceptingConnections(): void;
}

export interface OpenDatabaseInput {
  url: string;
  timeoutMilliseconds: number;
  maxConnections?: number;
}

export interface DatabaseHandle {
  readonly database: Database;
  close(): Promise<void>;
}

export interface DatabasePoolClientInterface {
  openDatabase(input: OpenDatabaseInput): DatabaseHandle;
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

export interface DatabaseClientInterface extends DatabaseHandle {
  checkAppRole(): Promise<void>;
  runAsUser<Result>(userTransaction: UserTransaction<Result>): Promise<Result>;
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
  { appUser, authUser }: MigrationRoles
): string {
  const url = toDatabaseUrl(connection);
  const appOption = toRoleOption(MIGRATION_APP_ROLE_SETTING, appUser);
  const authOption = toRoleOption(MIGRATION_AUTH_ROLE_SETTING, authUser);

  url.searchParams.set('options', `${appOption} ${authOption}`);
  return url.toString();
}

export function toPostgresEnv(connection: DatabaseConnection): Record<string, string> {
  return {
    PGHOST: connection.host,
    PGPORT: String(connection.port),
    PGDATABASE: connection.name,
    PGUSER: connection.user,
    PGPASSWORD: connection.password,
    PGCONNECT_TIMEOUT: '5',
  };
}

function toRoleOption(setting: string, user: string): string {
  const escaped = user.replace(/[\\\s]/g, '\\$&');
  return `-c ${setting}=${escaped}`;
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
