import { describe, expect, it } from 'vitest';

import { DeviceLoaderClient } from '../../../src/device-data/api/device-loader.client';
import { toDeviceTask } from '../../_fixtures/device-data/device-entries';
import { openHeldServer } from '../../_fixtures/device-data/held-server';

describe('first read of the device copy', () => {
  it('gives the tasks on the device while the server has not answered, and the new title after the answer', async () => {
    const { deviceData, syncServer, answer } = await openHeldServer({
      onDevice: [toDeviceTask('a', 'Pay rent'), toDeviceTask('b', 'Buy milk')],
      onServer: [toDeviceTask('a', 'Pay rent'), toDeviceTask('b', 'Buy oat milk')],
    });
    const loader = new DeviceLoaderClient(deviceData, syncServer);

    const { store } = await loader.whenCopied();
    const beforeAnswer = store.readTasks().map(task => task.title);
    answer.resolve();
    await loader.whenLoaded();
    const afterAnswer = store.readTasks().map(task => task.title);

    expect(beforeAnswer).toEqual(['Pay rent', 'Buy milk']);
    expect(afterAnswer).toEqual(['Pay rent', 'Buy oat milk']);
  });

  it('keeps the tasks on the device when the server does not answer', async () => {
    const { deviceData, syncServer, answer } = await openHeldServer({
      onDevice: [toDeviceTask('a', 'Pay rent')],
      onServer: [],
    });
    const loader = new DeviceLoaderClient(deviceData, syncServer);

    await loader.whenCopied();
    answer.reject(new Error('Server error'));
    const { store } = await loader.whenLoaded();

    expect(store.readTasks().map(task => task.title)).toEqual(['Pay rent']);
  });

  it('waits for the server when the device has no copy yet, and fails when that first load fails', async () => {
    const { deviceData, syncServer, answer } = await openHeldServer({
      onDevice: null,
      onServer: [],
    });
    const loader = new DeviceLoaderClient(deviceData, syncServer);
    let hasSettled = false;

    const firstRead = loader.whenCopied().finally(() => {
      hasSettled = true;
    });
    firstRead.catch(() => undefined);
    await new Promise(resolve => setTimeout(resolve, 10));
    const hadSettledBeforeAnswer = hasSettled;
    answer.reject(new Error('Server error'));

    await expect(firstRead).rejects.toThrow('Server error');
    expect(hadSettledBeforeAnswer).toBe(false);
  });

  it('asks the server once for reads that start together', async () => {
    const { deviceData, syncServer, answer, refreshes } = await openHeldServer({
      onDevice: [toDeviceTask('a', 'Pay rent')],
      onServer: [toDeviceTask('a', 'Pay rent')],
    });
    const loader = new DeviceLoaderClient(deviceData, syncServer);

    await loader.whenCopied();
    await loader.whenCopied();
    answer.resolve();
    await loader.whenLoaded();

    expect(refreshes).toHaveLength(1);
  });
});
