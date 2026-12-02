import { z } from 'zod';

import { parseSettings, portSchema, requiredTextSchema } from '../settings';

export const MIGRATION_APP_ROLE_SETTING = 'migration.app_role';

export const MIGRATION_AUTH_ROLE_SETTING = 'migration.auth_role';

export interface DatabaseConnection {
  host: string;
  port: number;
  name: string;
  user: string;
  password: string;
}

export const databaseServerSettingsSchema = z.object({
  DATABASE_HOST: requiredTextSchema,
  DATABASE_PORT: portSchema,
  DATABASE_NAME: requiredTextSchema,
  DATABASE_APP_USER: requiredTextSchema,
  DATABASE_AUTH_USER: requiredTextSchema,
});

const ownerSettingsSchema = databaseServerSettingsSchema.extend({
  DATABASE_OWNER_USER: requiredTextSchema,
  DATABASE_OWNER_PASSWORD: requiredTextSchema,
});

type DatabaseServerSettings = z.infer<typeof databaseServerSettingsSchema>;

interface ConnectionLogin {
  user: string;
  password: string;
}

export function parseMigrationDatabaseUrl(env: NodeJS.ProcessEnv): string {
  const settings = parseSettings(ownerSettingsSchema, env);
  const login = { user: settings.DATABASE_OWNER_USER, password: settings.DATABASE_OWNER_PASSWORD };
  const connection = toDatabaseConnection(settings, login);
  return createMigrationDatabaseUrl(connection, settings);
}

export function toDatabaseConnection(
  settings: DatabaseServerSettings,
  login: ConnectionLogin
): DatabaseConnection {
  return {
    host: settings.DATABASE_HOST,
    port: settings.DATABASE_PORT,
    name: settings.DATABASE_NAME,
    ...login,
  };
}

export function createDatabaseUrl(connection: DatabaseConnection): string {
  const url = toDatabaseUrl(connection);
  return url.toString();
}

export function createMigrationDatabaseUrl(
  connection: DatabaseConnection,
  settings: DatabaseServerSettings
): string {
  const url = toDatabaseUrl(connection);
  const appRoleOption = `-c ${MIGRATION_APP_ROLE_SETTING}=${settings.DATABASE_APP_USER}`;
  const authRoleOption = `-c ${MIGRATION_AUTH_ROLE_SETTING}=${settings.DATABASE_AUTH_USER}`;
  url.searchParams.set('options', `${appRoleOption} ${authRoleOption}`);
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
