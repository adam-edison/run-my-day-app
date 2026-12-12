import { describe, expect, it } from 'vitest';

import { DatabaseClient } from '../../src/database/database.client';
import { DatabasePoolClient } from '../../src/database/database-pool.client';
import { LoggerClientFake } from '../_fakes/logging/logger-client.fake';
import { createEmptyTestDatabase, migrateBefore } from '../_fixtures/database/migration-database';
import { migrateTestDatabase } from '../_fixtures/database/prepare-test-database';
import { toOwnerTestConfig } from '../_fixtures/server-config';
import { MigratedRoutineRepository } from '../_repositories/migrated-routine.repository';
import { TestUserRepository } from '../_repositories/test-user.repository';

describe('routine entry loop count migration', () => {
  it('gives a routine entry saved before the migration 1 loop', async () => {
    const settings = await createEmptyTestDatabase();
    await migrateBefore(settings, '0013_routine_entry_loop_count');
    const databasePoolClient = new DatabasePoolClient({ loggerClient: new LoggerClientFake() });
    const config = toOwnerTestConfig(settings);
    const databaseClient = new DatabaseClient({ config, databasePoolClient });
    const users = new TestUserRepository({ databaseClient });
    const routines = new MigratedRoutineRepository({ databaseClient });

    try {
      const userId = await users.createUser({ name: 'Test user', email: 'old@example.com' });
      const routineId = await routines.insertRoutine({ userId, name: 'Morning routine' });
      const innerRoutineId = await routines.insertRoutine({ userId, name: 'Cleaning routine' });
      await routines.insertRoutineEntry({ userId, routineId, innerRoutineId });
      await migrateTestDatabase(settings);

      expect(await routines.findLoopCounts(routineId)).toEqual([{ loopCount: 1 }]);
    } finally {
      await databaseClient.close();
    }
  });
});
