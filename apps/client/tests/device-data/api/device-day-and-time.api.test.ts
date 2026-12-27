import { expect, it } from 'vitest';

import { DeviceDayAndTimeClient } from '../../../src/device-data/api/device-day-and-time.client';
import type { DeviceDataEvent } from '../../../src/device-data/device-data.domain';
import { DayAndTimeApiFake } from '../../_fakes/day-and-time/day-and-time-api.fake';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import {
  createOpenDeviceData,
  createOpenDeviceLoader,
} from '../../_fixtures/device-data/open-device-data';

it('tells the pages about a new time zone after it is saved on the device', async () => {
  const database = await openDeviceDatabase();
  const deviceData = createOpenDeviceData(database);
  const dayAndTime = new DeviceDayAndTimeClient({
    deviceData,
    deviceLoader: createOpenDeviceLoader(deviceData, () => undefined),
    serverApi: new DayAndTimeApiFake(),
  });
  const { store } = await deviceData.whenOpen();
  const seen: [DeviceDataEvent, string | undefined][] = [];
  deviceData.subscribe(event => seen.push([event, store.readHistory().at(-1)?.timeZone]));

  await dayAndTime.saveDayAndTime(
    {
      dayStartsAt: '04:00',
      timeZoneMode: 'automatic',
      timeZone: 'America/Los_Angeles',
      firstDayOfWeek: 'monday',
    },
    new AbortController().signal
  );

  expect(seen).toEqual([['copyReplaced', 'America/Los_Angeles']]);
});
