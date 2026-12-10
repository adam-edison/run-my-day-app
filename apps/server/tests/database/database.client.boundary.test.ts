import { describe, expect, it } from 'vitest';

import { DatabaseRoleError } from '../../src/database/database.error';
import {
  createAppDatabaseClient,
  createOwnerDatabaseClient,
  createSingleConnectionDatabaseClient,
} from '../_fixtures/database/test-database';
import { UserIdSettingRepository } from '../_repositories/user-id-setting.repository';

describe('DatabaseClient', () => {
  describe('with the owner connection, the role check', () => {
    it('rejects the owner role and names the app role', async () => {
      const databaseClient = createOwnerDatabaseClient();

      function checkRole() {
        return databaseClient.checkAppRole();
      }

      const expectedError = new DatabaseRoleError('run_my_day_owner', 'run_my_day_app');
      await expect(checkRole).rejects.toThrow(expectedError.message);
    });
  });

  describe('with the app connection', () => {
    it('accepts the app role', async () => {
      const databaseClient = createAppDatabaseClient();
      const roleCheck = databaseClient.checkAppRole();
      await expect(roleCheck).resolves.toBeUndefined();
    });
  });

  describe('when a query runs as a user', () => {
    it('sets the user ID in the transaction', async () => {
      const userId = '6f1c2a9e-4b7d-4d3a-9a51-2c8e7b0f4d21';
      const databaseClient = createAppDatabaseClient();
      const settingRepository = new UserIdSettingRepository({ databaseClient });
      const rows = await databaseClient.runAsUser({
        userId,
        run: transaction => settingRepository.findTransactionUserId(transaction),
      });
      expect(rows).toEqual([{ userId }]);
    });

    it('clears the user ID on the connection after the transaction', async () => {
      const userId = '6f1c2a9e-4b7d-4d3a-9a51-2c8e7b0f4d21';
      const databaseClient = createSingleConnectionDatabaseClient();
      const settingRepository = new UserIdSettingRepository({ databaseClient });
      await databaseClient.runAsUser({
        userId,
        run: transaction => settingRepository.findTransactionUserId(transaction),
      });
      const rows = await settingRepository.findUserIdSetting();
      expect(rows).toEqual([{ userId: '' }]);
    });
  });
});
