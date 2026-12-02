import { describe, expect, inject, it } from 'vitest';

import { createOwnerPool, readDatabaseConfig } from '../_fixtures/database/test-database';

const tableKinds = "('r', 'p', 'v', 'm', 'f')";

describe('with the migrated database', () => {
  it('turns on row security on user ID tables', async () => {
    const pool = createOwnerPool();
    const result = await pool.query(`
      select c.relname as table_name
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      join pg_attribute a on a.attrelid = c.oid
      where n.nspname = 'public'
        and c.relkind in ${tableKinds}
        and a.attname = 'user_id'
        and not a.attisdropped
        and not c.relrowsecurity
      order by c.relname
    `);
    expect(result.rows).toEqual([]);
  });

  it('gives the app role no table', async () => {
    const pool = createOwnerPool();
    const { appUser } = readDatabaseConfig().database;
    const result = await pool.query(
      `select c.relname as table_name
      from pg_class c
      where c.relkind in ${tableKinds}
        and pg_get_userbyid(c.relowner) = $1`,
      [appUser]
    );
    expect(result.rows).toEqual([]);
  });

  it('gives the app role no BYPASSRLS', async () => {
    const pool = createOwnerPool();
    const { appUser } = readDatabaseConfig().database;
    const result = await pool.query(
      'select rolbypassrls as can_bypass_row_security from pg_roles where rolname = $1',
      [appUser]
    );
    expect(result.rows).toEqual([{ can_bypass_row_security: false }]);
  });

  it('limits the auth role to auth tables', async () => {
    const pool = createOwnerPool();
    const authUser = inject('databaseSettings').DATABASE_AUTH_USER;
    const result = await pool.query(
      `select distinct n.nspname as schema_name, c.relname as table_name
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      cross join lateral aclexplode(c.relacl) as privilege
      where privilege.grantee = to_regrole($1)
      order by n.nspname, c.relname`,
      [authUser]
    );
    expect(result.rows).toEqual([
      { schema_name: 'public', table_name: 'account' },
      { schema_name: 'public', table_name: 'session' },
      { schema_name: 'public', table_name: 'user' },
      { schema_name: 'public', table_name: 'verification' },
    ]);
  });
});
