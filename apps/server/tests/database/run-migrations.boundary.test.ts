import { expect, inject, it } from 'vitest';

import { runMigrations } from '../_fixtures/database/run-migrations';
import { createOwnerPool } from '../_fixtures/database/test-database';

const TEST_TIMEOUT_MILLISECONDS = 2000;

it('stops a migration that hangs', async () => {
  const pool = createOwnerPool();
  const lockClient = await pool.connect();
  await lockClient.query('begin');
  await lockClient.query('lock table drizzle.__drizzle_migrations');
  const settings = inject('databaseSettings');
  const migration = runMigrations(settings, TEST_TIMEOUT_MILLISECONDS);
  const migrationError = await migration.catch((error: unknown) => error);
  await lockClient.query('rollback');
  lockClient.release();
  expect(migrationError).toMatchObject({
    cause: { message: 'canceling statement due to statement timeout' },
  });
});
