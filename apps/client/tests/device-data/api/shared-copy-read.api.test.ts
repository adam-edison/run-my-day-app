import { describe, expect, it, vi } from 'vitest';

import { toDeviceTask, toSaveEntry } from '../../_fixtures/device-data/device-entries';
import {
  letRequestsStart,
  openAccount,
  openHeldCopies,
  toCopy,
} from '../../_fixtures/device-data/held-copies';

describe('one read of the server copy when the app opens', () => {
  it('asks the server once and saves the copy once when the sync and a page start together', async () => {
    const device = await openHeldCopies([toDeviceTask('a', 'Pay rent')]);

    const pageLoad = device.loader.whenLoaded();
    device.startSync();
    await letRequestsStart();
    device.reads[0]?.resolve(toCopy([toDeviceTask('a', 'Pay March rent')]));
    await pageLoad;
    await letRequestsStart();

    expect(device.reads).toHaveLength(1);
    expect(device.countSavedCopies()).toBe(1);
    expect(device.readTitles()).toEqual(['Pay March rent']);
  });

  it('asks again for a change that another device makes during the read, and keeps the newer copy when the older one arrives last', async () => {
    const device = await openHeldCopies([toDeviceTask('a', 'Pay rent')]);
    const pageLoad = device.loader.whenLoaded();
    await letRequestsStart();

    device.deviceData.notify('changeNoticed');
    device.startSync();
    await letRequestsStart();
    const readCount = device.reads.length;
    device.reads[1]?.resolve(toCopy([toDeviceTask('a', 'Pay March rent')]));
    await letRequestsStart();
    device.reads[0]?.resolve(toCopy([toDeviceTask('a', 'Pay rent')]));
    await pageLoad;

    expect(readCount).toBe(2);
    expect(device.readTitles()).toEqual(['Pay March rent']);
  });

  it('asks again after this device sends a change during the read, and drops the older copy', async () => {
    const device = await openHeldCopies([toDeviceTask('a', 'Pay March rent')]);
    const { signal } = new AbortController();
    const pageLoad = device.loader.whenLoaded();
    await letRequestsStart();

    device.deviceData.notify('changeSent');
    const secondRead = device.syncServer.refresh(signal);
    await letRequestsStart();
    device.reads[0]?.resolve(toCopy([toDeviceTask('a', 'Pay rent')]));
    await pageLoad;
    const afterOlderCopy = device.readTitles();
    device.reads[1]?.resolve(toCopy([toDeviceTask('a', 'Pay March rent in cash')]));
    await secondRead;

    expect(afterOlderCopy).toEqual(['Pay March rent']);
    expect(device.readTitles()).toEqual(['Pay March rent in cash']);
  });

  it('sends a change that waited while the app was closed, and never shows the older title', async () => {
    const device = await openHeldCopies([toDeviceTask('a', 'Pay rent')]);
    const entry = toSaveEntry('a1b2c3d4-0000-4000-8000-000000000001', 'a', 'Pay March rent');
    device.store.saveTask(toDeviceTask('a', 'Pay March rent'), { entry, itemId: 'a' });

    const pageLoad = device.loader.whenLoaded();
    device.startSync();
    await letRequestsStart();
    device.reads[0]?.resolve(toCopy([toDeviceTask('a', 'Pay rent')]));
    await pageLoad;
    const afterOlderCopy = device.readTitles();
    await vi.waitFor(() => expect(device.reads).toHaveLength(2));
    device.reads[1]?.resolve(toCopy([toDeviceTask('a', 'Pay March rent')]));
    await vi.waitFor(() => expect(device.countSavedCopies()).toBe(1));

    expect(afterOlderCopy).toEqual(['Pay March rent']);
    expect(device.outbox.readQueuedEntries()).toEqual([]);
    expect(device.readTitles()).toEqual(['Pay March rent']);
  });

  it('asks again after a finished read', async () => {
    const device = await openHeldCopies(null);
    const { signal } = new AbortController();
    const firstRead = device.syncServer.refresh(signal);
    await letRequestsStart();
    device.reads[0]?.resolve(toCopy([toDeviceTask('a', 'Pay rent')]));
    await firstRead;

    const secondRead = device.syncServer.refresh(signal);
    await letRequestsStart();
    device.reads[1]?.resolve(toCopy([toDeviceTask('a', 'Pay March rent')]));
    await secondRead;

    expect(device.readTitles()).toEqual(['Pay March rent']);
  });

  it('keeps the tasks on the device when the shared read fails, and the sync asks again after a second', async () => {
    const device = await openHeldCopies([toDeviceTask('a', 'Pay rent')]);
    const pageLoad = device.loader.whenLoaded();
    device.startSync();
    await letRequestsStart();

    device.reads[0]?.reject(new Error('Server error'));
    await pageLoad;
    const afterFailure = device.readTitles();
    await vi.waitFor(() => expect(device.reads).toHaveLength(2), { timeout: 3000 });
    device.reads[1]?.resolve(toCopy([toDeviceTask('a', 'Pay March rent')]));
    await letRequestsStart();

    expect(afterFailure).toEqual(['Pay rent']);
    expect(device.readTitles()).toEqual(['Pay March rent']);
  }, 4000);

  it('fails the first load of a device without a copy when the read fails, and loads on the second try', async () => {
    const device = await openHeldCopies(null);
    const failedLoad = device.loader.whenLoaded();
    failedLoad.catch(() => undefined);
    await letRequestsStart();
    device.reads[0]?.reject(new Error('Server error'));
    await expect(failedLoad).rejects.toThrow('Server error');

    const secondLoad = device.loader.whenLoaded();
    await letRequestsStart();
    device.reads[1]?.resolve(toCopy([toDeviceTask('a', 'Pay rent')]));
    await secondLoad;

    expect(device.readTitles()).toEqual(['Pay rent']);
  });

  it('keeps the tasks of an account that signs in during a read out of the old account, and reads them again for the new one', async () => {
    const ada = await openHeldCopies([toDeviceTask('a', 'Pay rent')]);
    const pageLoad = ada.loader.whenLoaded();
    await letRequestsStart();
    const lin = await openAccount();

    ada.deviceData.signInWith(lin);
    ada.reads[0]?.resolve(toCopy([toDeviceTask('b', 'Buy milk')]));
    await letRequestsStart();
    ada.reads[1]?.resolve(toCopy([toDeviceTask('b', 'Buy milk')]));
    await pageLoad;

    expect(ada.readTitles()).toEqual(['Pay rent']);
    expect(lin.store.readTasks().map(task => task.title)).toEqual(['Buy milk']);
  });

  it('shares the read of the new account with an older read that ends after the sign-in', async () => {
    const ada = await openHeldCopies([toDeviceTask('a', 'Pay rent')]);
    const adaLoad = ada.loader.whenLoaded();
    await letRequestsStart();
    const lin = await openAccount();

    ada.deviceData.signInWith(lin);
    const linLoad = ada.loader.whenLoaded();
    await letRequestsStart();
    ada.reads[0]?.resolve(toCopy([toDeviceTask('a', 'Pay rent')]));
    await letRequestsStart();
    ada.reads[1]?.resolve(toCopy([toDeviceTask('b', 'Buy milk')]));
    await Promise.all([adaLoad, linLoad]);

    expect(ada.reads).toHaveLength(2);
    expect(lin.store.readTasks().map(task => task.title)).toEqual(['Buy milk']);
  });
});
