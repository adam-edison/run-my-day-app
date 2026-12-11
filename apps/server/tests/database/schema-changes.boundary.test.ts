import { describe, expect, it } from 'vitest';

import { createAppDatabaseClient } from '../_fixtures/database/test-database';
import { SchemaChangeRepository } from '../_repositories/schema-change.repository';

describe('database schema changes by the app role', () => {
  describe('when the app role creates a table', () => {
    it('refuses the change', async () => {
      const databaseClient = createAppDatabaseClient();
      const schemaChanges = new SchemaChangeRepository({ databaseClient });

      const tableCreation = schemaChanges.createTable('note');

      await expect(tableCreation).rejects.toMatchObject({
        cause: { message: 'permission denied for schema public' },
      });
    });
  });

  describe('when the app role adds a column to a user data table', () => {
    it('refuses the change', async () => {
      const databaseClient = createAppDatabaseClient();
      const schemaChanges = new SchemaChangeRepository({ databaseClient });
      const columnAddition = schemaChanges.addColumnToTestRows('note');

      await expect(columnAddition).rejects.toMatchObject({
        cause: { message: 'must be owner of table test_row' },
      });
    });
  });

  describe('when the app role turns off row security on a user data table', () => {
    it('refuses the change', async () => {
      const databaseClient = createAppDatabaseClient();
      const schemaChanges = new SchemaChangeRepository({ databaseClient });
      const rowSecurityChange = schemaChanges.turnOffTestRowSecurity();

      await expect(rowSecurityChange).rejects.toMatchObject({
        cause: { message: 'must be owner of table test_row' },
      });
    });
  });

  describe('when the app role drops a user data table', () => {
    it('refuses the change', async () => {
      const databaseClient = createAppDatabaseClient();
      const schemaChanges = new SchemaChangeRepository({ databaseClient });
      const tableDrop = schemaChanges.dropTestRows();

      await expect(tableDrop).rejects.toMatchObject({
        cause: { message: 'must be owner of table test_row' },
      });
    });
  });
});
