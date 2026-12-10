import { drizzle } from 'drizzle-orm/node-postgres';

import type { LoggerClientInterface } from '../logging/logging.domain';
import type { Database, OpenDatabaseInput } from './database.domain';

export class DatabasePoolClient {
  private readonly loggerClient: LoggerClientInterface;

  constructor({ loggerClient }: { loggerClient: LoggerClientInterface }) {
    this.loggerClient = loggerClient;
  }

  openDatabase({ url, timeoutMilliseconds }: OpenDatabaseInput): Database {
    const connection = {
      connectionString: url,
      connectionTimeoutMillis: timeoutMilliseconds,
      statement_timeout: timeoutMilliseconds,
    };
    const database = drizzle({ connection });
    database.$client.on('error', error => {
      this.loggerClient.error(error, 'Idle database connection closed');
    });
    return database;
  }
}
