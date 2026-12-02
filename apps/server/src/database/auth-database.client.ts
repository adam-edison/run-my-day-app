import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { Pool } from 'pg';

import type { ServerConfig } from '../config';
import type { LoggerClient } from '../logging/logger.client';
import * as schema from './schema';

export type AuthDatabase = NodePgDatabase<typeof schema> & { $client: Pool };

interface AuthDatabaseClientInput {
  config: ServerConfig;
  loggerClient: LoggerClient;
}

export class AuthDatabaseClient {
  readonly database: AuthDatabase;
  private readonly loggerClient: LoggerClient;

  constructor({ config, loggerClient }: AuthDatabaseClientInput) {
    this.database = drizzle(config.database.authUrl, { schema });
    this.loggerClient = loggerClient;
    this.registerPoolErrorHandler();
  }

  async close(): Promise<void> {
    await this.database.$client.end();
  }

  private registerPoolErrorHandler(): void {
    this.database.$client.on('error', error => {
      this.loggerClient.error(error, 'Idle Better Auth database connection closed');
    });
  }
}
