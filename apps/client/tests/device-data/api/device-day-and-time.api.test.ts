import type { DayAndTimeApiInterface } from '@run-my-day/core/day-and-time-screen';
import { expect, it, vi } from 'vitest';

import { DeviceDayAndTimeClient } from '../../../src/device-data/api/device-day-and-time.client';
import type { DeviceDataEvent } from '../../../src/device-data/device-data-event.domain';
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

  await dayAndTime.saveDayAndTime({
    dayStartsAt: '04:00',
    timeZoneMode: 'automatic',
    timeZone: 'America/Los_Angeles',
    firstDayOfWeek: 'monday',
  });

  expect(seen).toEqual([['copyReplaced', 'America/Los_Angeles']]);
});

it('saves a day start on the device when its page closed before the server answered', async () => {
  const database = await openDeviceDatabase();
  const deviceData = createOpenDeviceData(database);
  const serverApi = new DayAndTimeApiFake();
  const save = vi.spyOn(serverApi, 'saveDayAndTime');
  const dayAndTime: DayAndTimeApiInterface = new DeviceDayAndTimeClient({
    deviceData,
    deviceLoader: createOpenDeviceLoader(deviceData, () => undefined),
    serverApi,
  });
  const { store } = await deviceData.whenOpen();
  const request = {
    dayStartsAt: '05:00',
    timeZoneMode: 'fixed',
    timeZone: 'UTC',
    firstDayOfWeek: 'monday',
  } as const;

  await dayAndTime.saveDayAndTime(request, AbortSignal.abort());

  expect(save).toHaveBeenCalledWith(request, expect.objectContaining({ aborted: false }));
  expect(store.readHistory().at(-1)?.dayStartsAt).toBe('05:00');
});
