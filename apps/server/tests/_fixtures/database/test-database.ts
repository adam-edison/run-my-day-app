import { inject, onTestFinished } from 'vitest';

import type { AppConfig } from '../../../src/app-config.domain';
import { DatabaseClient } from '../../../src/database/database.client';
import { DatabasePoolClient } from '../../../src/database/database-pool.client';
import { LoggerClientFake } from '../../_fakes/logging/logger-client.fake';
import { SingleConnectionDatabasePoolClientFake } from '../../_fakes/database/single-connection-database-pool-client.fake';
import { toDatabaseTestConfig, toOwnerTestConfig } from '../server-config';

export function createAppDatabaseClient(): DatabaseClient {
  const databaseSettings = inject('databaseSettings');
  const config = toDatabaseTestConfig(databaseSettings);
  return createTestDatabaseClient(config, DatabasePoolClient);
}

export function createOwnerDatabaseClient(): DatabaseClient {
  const databaseSettings = inject('databaseSettings');
  const config = toOwnerTestConfig(databaseSettings);
  return createTestDatabaseClient(config, DatabasePoolClient);
}

export function createSingleConnectionDatabaseClient(): DatabaseClient {
  const databaseSettings = inject('databaseSettings');
  const config = toDatabaseTestConfig(databaseSettings);
  return createTestDatabaseClient(config, SingleConnectionDatabasePoolClientFake);
}

function createTestDatabaseClient(
  config: AppConfig,
  PoolClient: typeof DatabasePoolClient
): DatabaseClient {
  const loggerClient = new LoggerClientFake();
  const databasePoolClient = new PoolClient({ loggerClient });
  const databaseClient = new DatabaseClient({ config, databasePoolClient });

  onTestFinished(() => databaseClient.close());
  return databaseClient;
}
