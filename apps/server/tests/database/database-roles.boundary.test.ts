import { describe, expect, inject, it } from 'vitest';

import { createOwnerDatabaseClient } from '../_fixtures/database/test-database';
import { DatabaseRoleRepository } from '../_repositories/database-role.repository';

describe('database roles in the migrated database', () => {
  describe('with a table that has a user ID column', () => {
    it('has row security turned on', async () => {
      const databaseClient = createOwnerDatabaseClient();
      const roleRepository = new DatabaseRoleRepository({ databaseClient });
      const columnLocation = { schemaName: 'public', columnName: 'user_id' };

      const tables = await roleRepository.findTablesWithoutRls(columnLocation);

      expect(tables).toEqual([]);
    });
  });

  describe('with the app role', () => {
    it('owns no table', async () => {
      const databaseClient = createOwnerDatabaseClient();
      const roleRepository = new DatabaseRoleRepository({ databaseClient });
      const appUser = inject('databaseSettings').DATABASE_APP_USER;

      const tables = await roleRepository.findOwnedTables(appUser);

      expect(tables).toEqual([]);
    });

    it('cannot bypass row security', async () => {
      const databaseClient = createOwnerDatabaseClient();
      const roleRepository = new DatabaseRoleRepository({ databaseClient });
      const appUser = inject('databaseSettings').DATABASE_APP_USER;

      const bypassFlags = await roleRepository.findRoleBypassFlag(appUser);

      expect(bypassFlags).toEqual([{ canBypassRowSecurity: false }]);
    });
  });

  describe('with the auth role', () => {
    it('owns no table', async () => {
      const databaseClient = createOwnerDatabaseClient();
      const roleRepository = new DatabaseRoleRepository({ databaseClient });
      const authUser = inject('databaseSettings').DATABASE_AUTH_USER;

      const tables = await roleRepository.findOwnedTables(authUser);

      expect(tables).toEqual([]);
    });

    it('bypasses row level security', async () => {
      const databaseClient = createOwnerDatabaseClient();
      const roleRepository = new DatabaseRoleRepository({ databaseClient });
      const authUser = inject('databaseSettings').DATABASE_AUTH_USER;

      const bypassFlags = await roleRepository.findRoleBypassFlag(authUser);

      expect(bypassFlags).toEqual([{ canBypassRowSecurity: true }]);
    });
  });
});
