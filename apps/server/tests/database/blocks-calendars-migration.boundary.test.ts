import { describe, expect, it } from 'vitest';

import { DatabaseClient } from '../../src/database/database.client';
import { DatabasePoolClient } from '../../src/database/database-pool.client';
import { LoggerClientFake } from '../_fakes/logging/logger-client.fake';
import { createEmptyTestDatabase, migrateBefore } from '../_fixtures/database/migration-database';
import { migrateTestDatabase } from '../_fixtures/database/prepare-test-database';
import { toOwnerTestConfig } from '../_fixtures/server-config';
import { MigratedBlocksCalendarRepository } from '../_repositories/migrated-blocks-calendar.repository';
import { TestUserRepository } from '../_repositories/test-user.repository';

describe('blocks calendars migration', () => {
  it('keeps the blocks calendar of each user with its events and its last read', async () => {
    const settings = await createEmptyTestDatabase();
    await migrateBefore(settings, '20270103195320_blocks_calendars');
    const databasePoolClient = new DatabasePoolClient({ loggerClient: new LoggerClientFake() });
    const config = toOwnerTestConfig(settings);
    const databaseClient = new DatabaseClient({ config, databasePoolClient });
    const users = new TestUserRepository({ databaseClient });
    const calendars = new MigratedBlocksCalendarRepository({ databaseClient });

    try {
      const ada = await users.createUser({ name: 'Ada', email: 'ada@example.com' });
      const bob = await users.createUser({ name: 'Bob', email: 'bob@example.com' });
      const eve = await users.createUser({ name: 'Eve', email: 'eve@example.com' });
      await calendars.insertConnectionWithChoice(ada, 'Workouts');
      await calendars.insertEvent(ada, 'Squats');
      await calendars.insertEvent(ada, 'Run');
      await calendars.insertConnectionWithChoice(bob, 'Family');
      await calendars.insertEvent(bob, 'Dinner');
      await calendars.insertConnectionWithoutChoice(eve);
      await migrateTestDatabase(settings);

      expect(await calendars.findBlocksCalendars(ada)).toEqual([
        { calendarId: 'Workouts', name: 'Workouts', isRead: true, eventTitles: ['Run', 'Squats'] },
      ]);
      expect(await calendars.findBlocksCalendars(bob)).toEqual([
        { calendarId: 'Family', name: 'Family', isRead: true, eventTitles: ['Dinner'] },
      ]);
      expect(await calendars.findBlocksCalendars(eve)).toEqual([]);
    } finally {
      await databaseClient.close();
    }
  });
});
