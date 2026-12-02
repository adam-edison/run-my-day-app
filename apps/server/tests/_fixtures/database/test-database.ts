import { Pool } from 'pg';
import { inject, onTestFinished } from 'vitest';

import { parseConfig, type ServerConfig } from '../../../src/config';
import {
  createDatabaseUrl,
  type DatabaseConnection,
} from '../../../src/database/database-settings';
import { DatabaseClient } from '../../../src/database/database.client';
import { createLogger } from '../../../src/logging/logger';
import { LoggerClient } from '../../../src/logging/logger.client';
import { TEST_CONFIG, TEST_ENV } from '../server-config';

export function readDatabaseConfig(): ServerConfig {
  const databaseSettings = inject('databaseSettings');
  const config = parseConfig({ ...TEST_ENV, ...databaseSettings });
  return { ...config, port: 0 };
}

export function readOwnerConfig(): ServerConfig {
  const config = readDatabaseConfig();
  const ownerConnection = readOwnerConnection();
  const appUrl = createDatabaseUrl(ownerConnection);
  return { ...config, database: { ...config.database, appUrl } };
}

export function createOwnerPool(): Pool {
  const ownerConnection = readOwnerConnection();
  const connectionString = createDatabaseUrl(ownerConnection);
  const pool = new Pool({ connectionString });
  onTestFinished(() => pool.end());
  return pool;
}

export function createTestDatabaseClient(config: ServerConfig): DatabaseClient {
  const logger = createLogger({ config: TEST_CONFIG, logDestination: undefined });
  const loggerClient = new LoggerClient({ logger });
  const databaseClient = new DatabaseClient({ config, loggerClient });
  onTestFinished(() => databaseClient.close());
  return databaseClient;
}

function readOwnerConnection(): DatabaseConnection {
  const settings = inject('databaseSettings');
  return {
    host: settings.DATABASE_HOST,
    port: Number(settings.DATABASE_PORT),
    name: settings.DATABASE_NAME,
    user: settings.DATABASE_OWNER_USER,
    password: settings.DATABASE_OWNER_PASSWORD,
  };
}
