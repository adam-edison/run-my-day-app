import { call } from '@orpc/server';
import { asValue } from 'awilix';
import { describe, expect, it } from 'vitest';

import { UserTransactionMiddleware } from '../../src/transactions/user-transaction.middleware';
import { TEST_CONFIG } from '../_fixtures/server-config';
import { createTestAppContainer } from '../_fixtures/test-app.container';

describe('UserTransactionMiddleware', () => {
  describe('when a signed-in request calls a procedure', () => {
    it('runs the procedure in a transaction for that user', async () => {
      const { appContainer, databaseClient } = createTestAppContainer();
      const scope = appContainer.createScope();
      const signedInUser = { id: '6f1c2a9e-4b7d-4d3a-9a51-2c8e7b0f4d21' };
      scope.register({ signedInUser: asValue(signedInUser) });
      const handledTransactions: unknown[] = [];
      const procedure = new UserTransactionMiddleware().signedInApi.health.handler(
        ({ context }) => {
          handledTransactions.push(context.scope.cradle.databaseTransaction);
          return { status: 'ok', version: TEST_CONFIG.version };
        }
      );
      const report = await call(procedure, {}, { context: { scope } });
      expect({ report, userIds: databaseClient.userIds, handledTransactions }).toEqual({
        report: { status: 'ok', version: TEST_CONFIG.version },
        userIds: ['6f1c2a9e-4b7d-4d3a-9a51-2c8e7b0f4d21'],
        handledTransactions: [databaseClient.transaction],
      });
    });
  });

  describe('when a request without a signed-in user calls a procedure', () => {
    it('refuses the call as unauthorized without a transaction', async () => {
      const { appContainer, databaseClient } = createTestAppContainer();
      const scope = appContainer.createScope();
      const procedure = new UserTransactionMiddleware().signedInApi.health.handler(() => ({
        status: 'ok',
        version: TEST_CONFIG.version,
      }));

      function runProcedure() {
        return call(procedure, {}, { context: { scope } });
      }

      await expect(runProcedure).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
      expect(databaseClient.userIds).toEqual([]);
    });
  });
});
