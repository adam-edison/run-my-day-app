import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { DeviceRunStoreClient } from '../../../src/device-data/api/device-run-store.client';
import {
  createDeviceDatabase,
  migrateDeviceDatabase,
} from '../../_fixtures/device-data/device-database';

describe('runs that an older version of the app saved on the device', () => {
  it('are gone after the update, together with their waiting records, while other waiting changes stay', async () => {
    const database = createDeviceDatabase();
    await migrateDeviceDatabase(database, 18);
    const older = JSON.stringify({ routineName: 'Morning routine' });
    const start = JSON.stringify({ type: 'recordRunStart', request: {} });
    const end = JSON.stringify({ type: 'recordRunEnd', request: {} });
    const completion = JSON.stringify({ type: 'completeTask', request: {} });
    database.run(sql`insert into routine_run (id, run) values ('morning', ${older})`);
    database.run(sql`insert into background_tasks (id, tasks) values (1, ${`[${older}]`})`);
    database.run(sql`insert into outbox_entry (id, change) values ('start', ${start})`);
    database.run(sql`insert into outbox_entry (id, change) values ('end', ${end})`);
    database.run(sql`insert into outbox_entry (id, change) values ('task', ${completion})`);

    await migrateDeviceDatabase(database);

    const waiting = database.all<{ id: string }>(sql`select id from outbox_entry`);
    expect(new DeviceRunStoreClient(database).readRuns()).toEqual({
      runs: [],
      background: [],
      eventMemory: { blocks: [], toldEventIds: [] },
      elsewhere: null,
    });
    expect(waiting.map(({ id }) => id)).toEqual(['task']);
  });
});
