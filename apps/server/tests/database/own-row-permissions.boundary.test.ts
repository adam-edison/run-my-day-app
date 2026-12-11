import { describe, expect, it } from 'vitest';

import {
  createAppTestRowRepository,
  createOwnerTestRowRepository,
} from '../_fixtures/database/test-row-repositories';
import { createTestUser } from '../_fixtures/database/test-users';

describe("database permissions on a user's own rows", () => {
  describe("when the row's owner runs a query that changes a label", () => {
    it('stores the new label', async () => {
      const rowOwnerId = await createTestUser();
      const appRows = createAppTestRowRepository();

      await appRows.createRowAsUser({ label: 'Pay rent', queryUserId: rowOwnerId, rowOwnerId });
      await appRows.updateLabelsAsUser({ label: 'Changed', queryUserId: rowOwnerId, rowOwnerId });

      const ownerRows = createOwnerTestRowRepository();
      const rowOwnerRows = await ownerRows.findRowOwnerLabels({ rowOwnerId });

      expect(rowOwnerRows).toEqual([{ label: 'Changed' }]);
    });
  });

  describe("when the row's owner runs a query that deletes a row", () => {
    it('removes the row', async () => {
      const rowOwnerId = await createTestUser();
      const appRows = createAppTestRowRepository();

      await appRows.createRowAsUser({ label: 'Pay rent', queryUserId: rowOwnerId, rowOwnerId });
      await appRows.deleteRowsAsUser({ queryUserId: rowOwnerId, rowOwnerId });

      const ownerRows = createOwnerTestRowRepository();
      const rowOwnerRows = await ownerRows.findRowOwnerLabels({ rowOwnerId });

      expect(rowOwnerRows).toEqual([]);
    });
  });
});
