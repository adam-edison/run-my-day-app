import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { DeviceCalendarClient } from '../../../src/device-data/api/device-calendar.client';
import { CalendarApiFake } from '../../_fakes/calendar/calendar-api.fake';
import {
  createDeviceDatabase,
  migrateDeviceDatabase,
} from '../../_fixtures/device-data/device-database';
import { createOpenDeviceData } from '../../_fixtures/device-data/open-device-data';

describe('saved calendar events from an older version of the app', () => {
  it('keeps the events that an older version saved, without a last read for each calendar', async () => {
    const migrationCountBeforeBlocksCalendars = 31;
    const database = createDeviceDatabase();
    await migrateDeviceDatabase(database, migrationCountBeforeBlocksCalendars);
    const rest = {
      kind: 'allDay',
      googleEventId: 'rest',
      title: 'Rest',
      startDate: '2026-12-23',
      endDate: '2026-12-24',
    };
    const olderRead = { events: [rest], lastReadAt: '2026-12-23T08:00:00.000Z', daysAhead: 2 };
    const savedText = JSON.stringify(olderRead);
    database.run(sql`insert into calendar_read (id, read) values (1, ${savedText})`);

    await migrateDeviceDatabase(database);
    const serverApi = new CalendarApiFake();
    serverApi.failsRead = true;
    const calendar = new DeviceCalendarClient({
      deviceData: createOpenDeviceData(database),
      serverApi,
    });

    expect(await calendar.findEvents()).toEqual({
      events: [rest],
      lastReadAt: '2026-12-23T08:00:00.000Z',
      blocksCalendarReads: [],
      daysAhead: 2,
    });
  });
});
