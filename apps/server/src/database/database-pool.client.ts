import { drizzle } from 'drizzle-orm/node-postgres';

import type { LoggerClientInterface } from '../logging/logging.domain';
import type {
  DatabaseHandle,
  DatabasePoolClientInterface,
  OpenDatabaseInput,
} from './database.domain';

export class DatabasePoolClient implements DatabasePoolClientInterface {
  private readonly loggerClient: LoggerClientInterface;

  constructor({ loggerClient }: { loggerClient: LoggerClientInterface }) {
    this.loggerClient = loggerClient;
  }

  openDatabase({ url, timeoutMilliseconds, maxConnections }: OpenDatabaseInput): DatabaseHandle {
    const connection = {
      connectionString: url,
      connectionTimeoutMillis: timeoutMilliseconds,
      statement_timeout: timeoutMilliseconds,
      max: maxConnections,
    };
    const database = drizzle({ connection });
    database.$client.on('error', error => {
      this.loggerClient.error(error, 'Idle database connection closed');
    });

    return { database, close: database.$client.end.bind(database.$client) };
  }
}
