import { drizzle } from 'drizzle-orm/node-postgres';

import type { Database, OpenDatabaseInput } from '../../../src/database/database.domain';
import { DatabasePoolClient } from '../../../src/database/database-pool.client';

export class SingleConnectionDatabasePoolClientFake extends DatabasePoolClient {
  override openDatabase({ url, timeoutMilliseconds }: OpenDatabaseInput): Database {
    const connection = {
      connectionString: url,
      connectionTimeoutMillis: timeoutMilliseconds,
      statement_timeout: timeoutMilliseconds,
      max: 1,
    };
    return drizzle({ connection });
  }
}
