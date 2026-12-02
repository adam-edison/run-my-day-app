import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import type { DatabaseTransaction } from '../../src/database/database';
import type { DatabaseClient } from '../../src/database/database.client';
import { DatabaseRoleError } from '../../src/database/database-role-error';
import {
  createTestDatabaseClient,
  readDatabaseConfig,
  readOwnerConfig,
} from '../_fixtures/database/test-database';

const USER_ID = '6f1c2a9e-4b7d-4d3a-9a51-2c8e7b0f4d21';

const readUserIdQuery = sql`select coalesce(current_setting('app.user_id', true), '') as user_id`;

async function readTransactionUserId(transaction: DatabaseTransaction): Promise<unknown> {
  const result = await transaction.execute(readUserIdQuery);
  return result.rows;
}

function createAppDatabaseClient(): DatabaseClient {
  const config = readDatabaseConfig();
  return createTestDatabaseClient(config);
}

function createOwnerDatabaseClient(): DatabaseClient {
  const config = readOwnerConfig();
  return createTestDatabaseClient(config);
}

describe('with the owner connection', () => {
  it('refuses to start and names the app role', async () => {
    const databaseClient = createOwnerDatabaseClient();
    const checkRole = () => databaseClient.checkAppRole();
    const expectedError = new DatabaseRoleError('run_my_day_app');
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
    const databaseClient = createAppDatabaseClient();
    const rows = await databaseClient.runAsUser({ userId: USER_ID, run: readTransactionUserId });
    expect(rows).toEqual([{ user_id: USER_ID }]);
  });

  it('clears the user ID after the transaction', async () => {
    const databaseClient = createAppDatabaseClient();
    await databaseClient.runAsUser({ userId: USER_ID, run: readTransactionUserId });
    const result = await databaseClient.database.execute(readUserIdQuery);
    expect(result.rows).toEqual([{ user_id: '' }]);
  });
});
