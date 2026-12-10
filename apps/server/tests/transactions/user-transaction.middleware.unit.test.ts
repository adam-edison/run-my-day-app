import { call } from '@orpc/server';
import { asValue } from 'awilix';
import { describe, expect, it } from 'vitest';

import { SignedInAuthenticationClientFake } from '../_fakes/authentication/authentication-client.fake';
import { TEST_CONFIG } from '../_fixtures/server-config';
import { createTestAppContainer } from '../_fixtures/test-app.container';

describe('UserTransactionMiddleware', () => {
  describe('when a signed-in request calls a procedure', () => {
    it('runs the procedure in a transaction for that user', async () => {
      const { appContainer, databaseClient } = createTestAppContainer();
      const signedInUser = { id: '0b7a3c52-1e4f-4f7e-9d0b-6d2f6f0f6a11' };
      const authenticationClient = new SignedInAuthenticationClientFake(signedInUser);
      appContainer.register({ authenticationClient: asValue(authenticationClient) });
      const scope = appContainer.createScope();
      const handledTransactions: unknown[] = [];
      const { userTransactionMiddleware } = appContainer.cradle;
      const procedure = userTransactionMiddleware.signedInApi.health.handler(({ context }) => {
        handledTransactions.push(context.scope.cradle.databaseTransaction);
        return { status: 'ok', version: TEST_CONFIG.version };
      });
      const report = await call(procedure, {}, { context: { scope, headers: {} } });
      expect({ report, userIds: databaseClient.userIds, handledTransactions }).toEqual({
        report: { status: 'ok', version: TEST_CONFIG.version },
        userIds: ['0b7a3c52-1e4f-4f7e-9d0b-6d2f6f0f6a11'],
        handledTransactions: [databaseClient.transaction],
      });
    });
  });

  describe('when a request without a session calls a procedure', () => {
    it('refuses the call as unauthorized without a transaction', async () => {
      const { appContainer, databaseClient } = createTestAppContainer();
      const scope = appContainer.createScope();
      const { userTransactionMiddleware } = appContainer.cradle;
      const procedure = userTransactionMiddleware.signedInApi.health.handler(() => ({
        status: 'ok',
        version: TEST_CONFIG.version,
      }));

      function runProcedure() {
        return call(procedure, {}, { context: { scope, headers: {} } });
      }

      await expect(runProcedure).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
      expect(databaseClient.userIds).toEqual([]);
    });
  });
});
