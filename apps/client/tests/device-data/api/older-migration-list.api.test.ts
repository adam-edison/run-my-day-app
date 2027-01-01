import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import {
  createDeviceDatabase,
  giveMigrationListOfDrizzle045,
  migrateDeviceDatabase,
  migrationNames,
  readMigrationList,
} from '../../_fixtures/device-data/device-database';
import { toDeviceTask } from '../../_fixtures/device-data/device-entries';
import { createOpenDeviceData } from '../../_fixtures/device-data/open-device-data';

const rentId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const migrationCountsOfDrizzle045 = Array.from({ length: 33 }, (_, index) => index + 1);

describe('device database that Drizzle 0.45 made', () => {
  it.each(migrationCountsOfDrizzle045)(
    'keeps its task and its waiting change when it had the first %i migrations',
    async migrationCount => {
      const database = createDeviceDatabase();
      await migrateDeviceDatabase(database, migrationCount);
      const rent = toDeviceTask(rentId, 'Pay rent');
      const renamed = { type: 'updateTask', request: { id: rentId, title: 'Pay March rent' } };
      database.run(
        sql`insert into task (id, position, task) values (${rentId}, 0, ${JSON.stringify(rent)})`
      );
      database.run(
        sql`insert into outbox_entry (id, change) values ('renamed', ${JSON.stringify(renamed)})`
      );
      giveMigrationListOfDrizzle045(database);

      await migrateDeviceDatabase(database);
      const { outbox } = await createOpenDeviceData(database).whenOpen();
      const entries = outbox.readQueuedEntries();
      const rows = database.all<{ task: string }>(sql`select task from task`);

      expect(rows.map(row => JSON.parse(row.task))).toEqual([rent]);
      expect(entries.map(entry => entry.change)).toEqual([renamed]);
      expect(readMigrationList(database)).toEqual(migrationNames);
    }
  );

  it('runs no migration again when the app opens a second time', async () => {
    const database = createDeviceDatabase();
    await migrateDeviceDatabase(database, 33);
    giveMigrationListOfDrizzle045(database);
    await migrateDeviceDatabase(database);

    await migrateDeviceDatabase(database);

    expect(readMigrationList(database)).toEqual(migrationNames);
  });
});

describe('new device database', () => {
  it('runs each migration once', async () => {
    const database = createDeviceDatabase();

    await migrateDeviceDatabase(database);

    expect(readMigrationList(database)).toEqual(migrationNames);
  });
});
