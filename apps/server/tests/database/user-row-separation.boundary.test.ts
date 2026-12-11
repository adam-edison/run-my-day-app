import { describe, expect, it } from 'vitest';

import { createSingleConnectionDatabaseClient } from '../_fixtures/database/test-database';
import {
  createAppTestRowRepository,
  createOwnerTestRowRepository,
} from '../_fixtures/database/test-row-repositories';
import { createTestUser } from '../_fixtures/database/test-users';
import { TestRowRepository } from '../_repositories/test-row.repository';

describe("database separation of users' rows", () => {
  describe("when one user's query reads rows", () => {
    it("returns only that user's rows", async () => {
      const queryUserId = await createTestUser();
      const otherUserId = await createTestUser();
      const appRows = createAppTestRowRepository();
      await appRows.createRowAsUser({ label: 'Pay rent', queryUserId, rowOwnerId: queryUserId });
      await appRows.createRowAsUser({
        label: 'Call the dentist',
        queryUserId: otherUserId,
        rowOwnerId: otherUserId,
      });

      const visibleRows = await appRows.findLabelsAsUser({ queryUserId });

      expect(visibleRows).toEqual([{ label: 'Pay rent' }]);
    });
  });

  describe("when one user's query tries to add another's row", () => {
    it('refuses the row', async () => {
      const queryUserId = await createTestUser();
      const rowOwnerId = await createTestUser();
      const appRows = createAppTestRowRepository();
      const creation = appRows.createRowAsUser({ label: 'Pay rent', queryUserId, rowOwnerId });

      await expect(creation).rejects.toMatchObject({
        cause: { message: 'new row violates row-level security policy for table "test_row"' },
      });
    });

    it('stores nothing', async () => {
      const queryUserId = await createTestUser();
      const rowOwnerId = await createTestUser();
      const appRows = createAppTestRowRepository();
      const creation = appRows.createRowAsUser({ label: 'Pay rent', queryUserId, rowOwnerId });

      await expect(creation).rejects.toMatchObject({ cause: { code: '42501' } });

      const ownerRows = createOwnerTestRowRepository();
      const rowOwnerRows = await ownerRows.findRowOwnerLabels({ rowOwnerId });

      expect(rowOwnerRows).toEqual([]);
    });
  });

  describe("when a query with no user set follows an earlier user's query on one connection", () => {
    it('returns no rows', async () => {
      const earlierQueryUserId = await createTestUser();
      const appRows = createAppTestRowRepository();
      await appRows.createRowAsUser({
        label: 'Pay rent',
        queryUserId: earlierQueryUserId,
        rowOwnerId: earlierQueryUserId,
      });
      const databaseClient = createSingleConnectionDatabaseClient();
      const oneConnectionRows = new TestRowRepository({ databaseClient });
      await oneConnectionRows.findLabelsAsUser({ queryUserId: earlierQueryUserId });

      const rowsWithoutUser = await oneConnectionRows.findLabelsWithoutUser();

      expect(rowsWithoutUser).toEqual([]);
    });
  });
});
