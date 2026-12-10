import { sql } from 'drizzle-orm';

import type { AppConfig } from '../app-config.domain';
import type {
  ConnectedRole,
  Database,
  DatabaseClientInterface,
  DatabaseHandle,
  DatabasePoolClientInterface,
  UserTransaction,
} from './database.domain';
import { DatabaseRoleError } from './database.error';

interface DatabaseClientInput {
  config: AppConfig;
  databasePoolClient: DatabasePoolClientInterface;
}

export class DatabaseClient implements DatabaseClientInterface {
  private readonly handle: DatabaseHandle;
  private readonly appUser: string;

  get database(): Database {
    return this.handle.database;
  }

  constructor({ config, databasePoolClient }: DatabaseClientInput) {
    const { appUrl, appUser, timeoutMilliseconds } = config.database;
    this.handle = databasePoolClient.openDatabase({ url: appUrl, timeoutMilliseconds });
    this.appUser = appUser;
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
      throw new DatabaseRoleError(connectedRole?.role_name ?? 'unknown', this.appUser);
    }
  }

  runAsUser<Result>({ userId, run }: UserTransaction<Result>): Promise<Result> {
    return this.database.transaction(async transaction => {
      await transaction.execute(sql`select set_config('app.user_id', ${userId}, true)`);
      return run(transaction);
    });
  }

  close(): Promise<void> {
    return this.handle.close();
  }

  private isAppRole(connectedRole: ConnectedRole | undefined): boolean {
    if (connectedRole === undefined) {
      return false;
    }

    const isExpectedRole = connectedRole.role_name === this.appUser;
    const isPrivileged = connectedRole.is_superuser || connectedRole.can_bypass_row_security;
    return isExpectedRole && !isPrivileged;
  }
}
