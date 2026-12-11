import { sql } from 'drizzle-orm';

import type {
  Database,
  RepositoryDatabaseClientInterface,
} from '../../src/database/database.domain';
import type { ColumnLocation, RoleBypassFlag, TableNameResult } from './database-role.domain';

export class DatabaseRoleRepository {
  private readonly database: Database;

  constructor({ databaseClient }: { databaseClient: RepositoryDatabaseClientInterface }) {
    this.database = databaseClient.database;
  }

  async findTablesWithoutRls({ schemaName, columnName }: ColumnLocation) {
    const result = await this.database.execute<TableNameResult>(sql`
      SELECT tables.tablename AS "tableName"
      FROM pg_tables AS tables
      JOIN information_schema.columns AS columns
        ON columns.table_schema = tables.schemaname AND columns.table_name = tables.tablename
      WHERE tables.schemaname = ${schemaName}
        AND columns.column_name = ${columnName}
        AND NOT tables.rowsecurity
      ORDER BY tables.tablename
    `);
    return result.rows;
  }

  async findOwnedTables(roleName: string) {
    const result = await this.database.execute<TableNameResult>(sql`
      SELECT tablename AS "tableName" FROM pg_tables WHERE tableowner = ${roleName}
    `);
    return result.rows;
  }

  async findTableGrants(role: string, table: string) {
    const result = await this.database.execute<{ privilege: string }>(sql`
      SELECT privilege_type AS privilege
      FROM information_schema.table_privileges
      WHERE grantee = ${role} AND table_schema = 'public' AND table_name = ${table}
      ORDER BY privilege_type
    `);
    return result.rows;
  }

  async findRoleBypassFlag(roleName: string) {
    const result = await this.database.execute<RoleBypassFlag>(sql`
      SELECT rolbypassrls AS "canBypassRowSecurity" FROM pg_roles WHERE rolname = ${roleName}
    `);
    return result.rows;
  }
}
