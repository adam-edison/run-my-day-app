import { describe, expect, it } from 'vitest';

import {
  createAppTestRowRepository,
  createOwnerTestRowRepository,
} from '../_fixtures/database/test-row-repositories';
import { createTestUser, deleteTestUser } from '../_fixtures/database/test-users';

describe("database cleanup of a deleted user's rows", () => {
  describe('when a user is deleted', () => {
    it("deletes that user's rows", async () => {
      const userId = await createTestUser();
      const appRows = createAppTestRowRepository();
      await appRows.createRowAsUser({ label: 'Pay rent', queryUserId: userId, rowOwnerId: userId });
      await deleteTestUser(userId);
      const ownerRows = createOwnerTestRowRepository();
      const rowOwnerRows = await ownerRows.findRowOwnerLabels({ rowOwnerId: userId });

      expect(rowOwnerRows).toEqual([]);
    });
  });
});
