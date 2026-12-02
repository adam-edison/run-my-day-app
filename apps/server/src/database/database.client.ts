import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';

import type { ServerConfig } from '../config';
import type { LoggerClient } from '../logging/logger.client';
import type { Database, DatabaseClientInterface, UserTransaction } from './database';
import { DatabaseRoleError } from './database-role-error';

interface DatabaseClientInput {
  config: ServerConfig;
  loggerClient: LoggerClient;
}

interface ConnectedRole extends Record<string, unknown> {
  role_name: string;
  is_superuser: boolean;
  can_bypass_row_security: boolean;
}

export class DatabaseClient implements DatabaseClientInterface {
  readonly database: Database;
  private readonly appUser: string;
  private readonly loggerClient: LoggerClient;

  constructor({ config, loggerClient }: DatabaseClientInput) {
    this.database = drizzle(config.database.appUrl);
    this.appUser = config.database.appUser;
    this.loggerClient = loggerClient;
    this.registerPoolErrorHandler();
  }

  async checkAppRole(): Promise<void> {
    const result = await this.database.execute<ConnectedRole>(sql`
      select current_user as role_name,
        rolsuper as is_superuser,
        rolbypassrls as can_bypass_row_security
      from pg_roles
      where rolname = current_user
    `);
    const [connectedRole] = result.rows;

    if (!this.isAppRole(connectedRole)) {
      throw new DatabaseRoleError(this.appUser);
    }
  }

  runAsUser<Result>({ userId, run }: UserTransaction<Result>): Promise<Result> {
    return this.database.transaction(async transaction => {
      await transaction.execute(sql`select set_config('app.user_id', ${userId}, true)`);
      return run(transaction);
    });
  }

  async close(): Promise<void> {
    await this.database.$client.end();
  }

  private isAppRole(connectedRole: ConnectedRole | undefined): boolean {
    if (connectedRole === undefined) {
      return false;
    }

    const isExpectedRole = connectedRole.role_name === this.appUser;
    const isPrivileged = connectedRole.is_superuser || connectedRole.can_bypass_row_security;
    return isExpectedRole && !isPrivileged;
  }

  private registerPoolErrorHandler(): void {
    this.database.$client.on('error', error => {
      this.loggerClient.error(error, 'Idle database connection closed');
    });
  }
}
