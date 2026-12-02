import { call } from '@orpc/server';
import { asValue } from 'awilix';
import { describe, expect, it } from 'vitest';

import type { ApiContext } from '../../src/api/api-implementer';
import { signedInApi } from '../../src/api/user-transaction.middleware';
import { SIGNED_IN_USER } from '../_fakes/authentication/authentication-client.fake';
import { TEST_CONFIG } from '../_fixtures/server-config';
import { createTestAppContainer, findDatabaseClientFake } from '../_fixtures/test-app-container';

const healthReport = { status: 'ok' as const, version: TEST_CONFIG.version };

function createTransactionRecorder(seenTransactions: unknown[]) {
  return ({ context }: { context: ApiContext }) => {
    seenTransactions.push(context.scope.cradle.databaseTransaction);
    return healthReport;
  };
}

describe('with a signed-in user', () => {
  it('runs the procedure as the user', async () => {
    const appContainer = createTestAppContainer();
    const scope = appContainer.createScope();
    scope.register({ signedInUser: asValue(SIGNED_IN_USER) });
    const seenTransactions: unknown[] = [];
    const recordTransaction = createTransactionRecorder(seenTransactions);
    const procedure = signedInApi.health.handler(recordTransaction);
    await call(procedure, {}, { context: { scope } });
    const databaseClient = findDatabaseClientFake(appContainer);
    expect({ userIds: databaseClient.userIds, seenTransactions }).toEqual({
      userIds: [SIGNED_IN_USER.id],
      seenTransactions: [databaseClient.transaction],
    });
  });
});

describe('without a signed-in user', () => {
  it('refuses the call as unauthorized', async () => {
    const appContainer = createTestAppContainer();
    const scope = appContainer.createScope();
    const recordTransaction = createTransactionRecorder([]);
    const procedure = signedInApi.health.handler(recordTransaction);
    const runProcedure = () => call(procedure, {}, { context: { scope } });
    await expect(runProcedure).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  });
});
