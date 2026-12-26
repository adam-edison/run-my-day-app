import type { DatabaseTestSettings } from './database.domain';
import { toOwnerTestConfig } from '../server-config';
import { DatabaseClient } from '../../../src/database/database.client';
import { DatabasePoolClient } from '../../../src/database/database-pool.client';
import { LoggerClientFake } from '../../_fakes/logging/logger-client.fake';

export async function changeAsOwner(
  settings: DatabaseTestSettings,
  change: (database: DatabaseClient['database']) => Promise<void>
): Promise<void> {
  const config = toOwnerTestConfig(settings);
  const databasePoolClient = new DatabasePoolClient({ loggerClient: new LoggerClientFake() });
  const databaseClient = new DatabaseClient({ config, databasePoolClient });

  try {
    await change(databaseClient.database);
  } finally {
    await databaseClient.close();
  }
}
