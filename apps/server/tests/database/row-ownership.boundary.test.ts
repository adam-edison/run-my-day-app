import { describe, expect, it } from 'vitest';

import { createSingleConnectionDatabaseClient } from '../_fixtures/database/test-database';
import {
  createAppTestRowRepository,
  createOwnerTestRowRepository,
} from '../_fixtures/database/test-row-repositories';
import { createTestUser } from '../_fixtures/database/test-users';
import { TestRowRepository } from '../_repositories/test-row.repository';

describe('database rule that a row keeps its owner', () => {
  describe("when the row's owner runs a query that gives the row away", () => {
    it('refuses the change', async () => {
      const queryUserId = await createTestUser();
      const newOwnerId = await createTestUser();
      const appRows = createAppTestRowRepository();
      await appRows.createRowAsUser({ label: 'Pay rent', queryUserId, rowOwnerId: queryUserId });
      const ownerChange = appRows.updateOwnersAsUser({ queryUserId, newOwnerId });

      await expect(ownerChange).rejects.toMatchObject({
        cause: { message: 'new row violates row-level security policy for table "test_row"' },
      });
    });
  });

  describe("when a query with no user set follows an earlier user's query on one connection", () => {
    it('keeps the row owner unchanged', async () => {
      const earlierQueryUserId = await createTestUser();
      const newOwnerId = await createTestUser();
      const appRows = createAppTestRowRepository();

      await appRows.createRowAsUser({
        label: 'Pay rent',
        queryUserId: earlierQueryUserId,
        rowOwnerId: earlierQueryUserId,
      });

      const databaseClient = createSingleConnectionDatabaseClient();
      const oneConnectionRows = new TestRowRepository({ databaseClient });

      await oneConnectionRows.findLabelsAsUser({ queryUserId: earlierQueryUserId });
      await oneConnectionRows.updateOwnersWithoutUser({ newOwnerId });

      const ownerRows = createOwnerTestRowRepository();
      const rowOwnerRows = await ownerRows.findRowOwnerLabels({ rowOwnerId: earlierQueryUserId });

      expect(rowOwnerRows).toEqual([{ label: 'Pay rent' }]);
    });
  });
});
