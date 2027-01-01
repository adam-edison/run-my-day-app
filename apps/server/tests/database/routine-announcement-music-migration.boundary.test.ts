import { describe, expect, it } from 'vitest';

import { DatabaseClient } from '../../src/database/database.client';
import { DatabasePoolClient } from '../../src/database/database-pool.client';
import { LoggerClientFake } from '../_fakes/logging/logger-client.fake';
import { createEmptyTestDatabase, migrateBefore } from '../_fixtures/database/migration-database';
import { migrateTestDatabase } from '../_fixtures/database/prepare-test-database';
import { toOwnerTestConfig } from '../_fixtures/server-config';
import { MigratedAnnouncementRepository } from '../_repositories/migrated-announcement.repository';
import { TestUserRepository } from '../_repositories/test-user.repository';

describe('routine announcement music migration', () => {
  it('lowers the music of each old routine to 40%, and refuses 101%', async () => {
    const settings = await createEmptyTestDatabase();
    await migrateBefore(settings, '20270103195322_routine_announcement_music');
    const databasePoolClient = new DatabasePoolClient({ loggerClient: new LoggerClientFake() });
    const config = toOwnerTestConfig(settings);
    const databaseClient = new DatabaseClient({ config, databasePoolClient });
    const users = new TestUserRepository({ databaseClient });
    const routines = new MigratedAnnouncementRepository({ databaseClient });

    try {
      const ada = await users.createUser({ name: 'Ada', email: 'ada@example.com' });
      await routines.insertRoutine(ada, 'Morning routine');
      await migrateTestDatabase(settings);

      expect(await routines.findAnnouncementMusic(ada)).toEqual([
        {
          name: 'Morning routine',
          announcementMusic: 'lower',
          loweredMusicPercent: 40,
          rewindsMusic: false,
        },
      ]);
      await expect(routines.setLoweredMusicPercent(ada, 101)).rejects.toThrow();
    } finally {
      await databaseClient.close();
    }
  });
});
