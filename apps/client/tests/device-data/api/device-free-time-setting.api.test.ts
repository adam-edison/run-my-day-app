import { describe, expect, it } from 'vitest';

import { openDeviceAnnouncementSettings } from '../../_fixtures/device-data/device-announcement-settings';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';

describe('the announcement settings on SQLite', () => {
  it('starts with the free time announcement on', async () => {
    const { client } = await openDeviceAnnouncementSettings(await openDeviceDatabase());

    expect(await client.readSettings()).toEqual({ announcesFreeTime: true });
  });

  it('keeps the switch off without a connection, and waits to send it', async () => {
    const database = await openDeviceDatabase();
    const { client } = await openDeviceAnnouncementSettings(database);

    await client.saveSettings({ announcesFreeTime: false });
    const reopened = await openDeviceAnnouncementSettings(database);

    expect(await reopened.client.readSettings()).toEqual({ announcesFreeTime: false });
    expect(reopened.outbox.readQueuedEntries().map(({ change }) => change)).toEqual([
      { type: 'saveAnnouncementSettings', request: { announcesFreeTime: false } },
    ]);
  });

  it('takes the switch that another device turned off', async () => {
    const { client, receiveCopy } = await openDeviceAnnouncementSettings(
      await openDeviceDatabase()
    );

    receiveCopy({ announcesFreeTime: false });

    expect(await client.readSettings()).toEqual({ announcesFreeTime: false });
  });
});
