import { and, asc, eq, inArray, not, sql } from 'drizzle-orm';

import type {
  Database,
  RepositoryDatabaseClientInterface,
} from '../../src/database/database.domain';
import type { ColumnLocation, RoleBypassFlag, TableNameResult } from './database-role.domain';
import { pgAttribute, pgClass, pgNamespace, pgRoles } from './postgres-catalog.schema';

const TABLE_KINDS = ['r', 'p', 'v', 'm', 'f'];

export class DatabaseRoleRepository {
  private readonly database: Database;

  constructor({ databaseClient }: { databaseClient: RepositoryDatabaseClientInterface }) {
    this.database = databaseClient.database;
  }

  findTablesWithoutRls({ schemaName, columnName }: ColumnLocation): Promise<TableNameResult[]> {
    const namespaceJoin = eq(pgNamespace.oid, pgClass.relnamespace);
    const attributeJoin = eq(pgAttribute.attrelid, pgClass.oid);
    const isInSchema = eq(pgNamespace.nspname, schemaName);
    const isTable = inArray(pgClass.relkind, TABLE_KINDS);
    const hasColumn = eq(pgAttribute.attname, columnName);
    const isKept = eq(pgAttribute.attisdropped, false);
    const lacksRowSecurity = not(pgClass.relrowsecurity);
    const conditions = and(isInSchema, isTable, hasColumn, isKept, lacksRowSecurity);
    const byTableName = asc(pgClass.relname);
    return this.database
      .select({ tableName: pgClass.relname })
      .from(pgClass)
      .innerJoin(pgNamespace, namespaceJoin)
      .innerJoin(pgAttribute, attributeJoin)
      .where(conditions)
      .orderBy(byTableName);
  }

  findOwnedTables(roleName: string): Promise<TableNameResult[]> {
    const roleJoin = eq(pgRoles.oid, pgClass.relowner);
    const isTable = inArray(pgClass.relkind, TABLE_KINDS);
    const isOwnedByRole = eq(pgRoles.rolname, roleName);
    const conditions = and(isTable, isOwnedByRole);
    return this.database
      .select({ tableName: pgClass.relname })
      .from(pgClass)
      .innerJoin(pgRoles, roleJoin)
      .where(conditions);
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

  findRoleBypassFlag(roleName: string): Promise<RoleBypassFlag[]> {
    const isRole = eq(pgRoles.rolname, roleName);
    return this.database
      .select({ canBypassRowSecurity: pgRoles.rolbypassrls })
      .from(pgRoles)
      .where(isRole);
  }
}
