import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import {
  createAppTestRowRepository,
  createOwnerTestRowRepository,
} from '../_fixtures/database/test-row-repositories';

describe("database protection of another user's rows", () => {
  describe("when one user's query tries to change another's row", () => {
    it('leaves the label unchanged', async () => {
      const queryUserId = randomUUID();
      const rowOwnerId = randomUUID();
      const appRows = createAppTestRowRepository();
      await appRows.createRowAsUser({ label: 'Pay rent', queryUserId: rowOwnerId, rowOwnerId });
      await appRows.updateLabelsAsUser({ label: 'Changed', queryUserId, rowOwnerId });
      const ownerRows = createOwnerTestRowRepository();
      const rowOwnerRows = await ownerRows.findRowOwnerLabels({ rowOwnerId });
      expect(rowOwnerRows).toEqual([{ label: 'Pay rent' }]);
    });
  });

  describe("when one user's query tries to delete another's row", () => {
    it('keeps the row', async () => {
      const queryUserId = randomUUID();
      const rowOwnerId = randomUUID();
      const appRows = createAppTestRowRepository();
      await appRows.createRowAsUser({ label: 'Pay rent', queryUserId: rowOwnerId, rowOwnerId });
      await appRows.deleteRowsAsUser({ queryUserId, rowOwnerId });
      const ownerRows = createOwnerTestRowRepository();
      const rowOwnerRows = await ownerRows.findRowOwnerLabels({ rowOwnerId });
      expect(rowOwnerRows).toEqual([{ label: 'Pay rent' }]);
    });
  });
});
