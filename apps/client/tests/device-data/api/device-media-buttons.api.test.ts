import { json } from 'node:stream/consumers';

import type { DeviceCopy } from '@run-my-day/core/contract';
import { firstMediaButtons } from '@run-my-day/core/media-buttons';
import { describe, expect, it, vi } from 'vitest';

import { openMediaButtonsPage } from '../../../../../packages/core/tests/_fixtures/media-buttons/media-buttons-page';
import { ContractVersionCheckClient } from '../../../src/app-update/api/contract-version-check.client';
import { DeviceMediaButtonsClient } from '../../../src/device-data/api/device-media-buttons.client';
import { SyncServerClient } from '../../../src/device-data/api/sync-server.client';
import { MediaButtonsApiClient } from '../../../src/media-buttons/api/media-buttons-api.client';
import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';
import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { toDeviceTask } from '../../_fixtures/device-data/device-entries';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import {
  createOpenDeviceData,
  createOpenDeviceLoader,
} from '../../_fixtures/device-data/open-device-data';
import { startHttpServer } from '../../_fixtures/http-server';

const { signal } = new AbortController();

describe('media buttons on the device', () => {
  it('reads the first actions, and then the actions of the newest copy from the server', async () => {
    const deviceData = createOpenDeviceData(await openDeviceDatabase());
    const { store } = await deviceData.whenOpen();
    const mediaButtons = new DeviceMediaButtonsClient({
      deviceData,
      deviceLoader: createOpenDeviceLoader(deviceData, vi.fn()),
      serverApi: { saveMediaButton: vi.fn() },
    });
    const before = await mediaButtons.readMediaButtons(signal);

    store.replaceWithServerCopy({
      tasks: [],
      routines: [],
      taskViews: [],
      history: [],
      mediaButtons: { ...firstMediaButtons, rewind: { type: 'skipTask' } },
      loadedAt: '2026-12-17T08:00:00.000Z',
    });

    expect(before.rewind).toEqual({ type: 'doNothing' });
    expect((await mediaButtons.readMediaButtons(signal)).rewind).toEqual({ type: 'skipTask' });
  });

  it('sends a choice to the server, keeps the answer on the device, and announces it', async () => {
    const receive = vi.fn();
    const origin = await startHttpServer(async (request, response) => {
      receive(request.url, await json(request));
      const answer = { ...firstMediaButtons, rewind: { type: 'stopRun' } };
      response.setHeader('Content-Type', 'application/json');
      response.end(JSON.stringify({ json: answer }));
    });
    const deviceData = createOpenDeviceData(await openDeviceDatabase());
    const onEvent = vi.fn();
    deviceData.subscribe(onEvent);
    const serverConnection = new ServerConnectionClient({
      serverOrigin: origin,
      requestTimeoutMilliseconds: 10_000,
      contractVersionCheck: new ContractVersionCheckClient(),
    });
    const mediaButtons = new DeviceMediaButtonsClient({
      deviceData,
      deviceLoader: createOpenDeviceLoader(deviceData, vi.fn()),
      serverApi: new MediaButtonsApiClient({ serverConnection }),
    });

    await mediaButtons.saveMediaButton({ button: 'rewind', action: { type: 'stopRun' } });

    expect(receive.mock.calls).toEqual([
      ['/rpc/mediaButtons/save', { json: { button: 'rewind', action: { type: 'stopRun' } } }],
    ]);
    expect((await mediaButtons.readMediaButtons(signal)).rewind).toEqual({ type: 'stopRun' });
    expect(onEvent.mock.calls).toEqual([['mediaButtonsSaved']]);
  });

  it('keeps the action on the device when the server does not save a choice', async () => {
    const deviceData = createOpenDeviceData(await openDeviceDatabase());
    const mediaButtons = new DeviceMediaButtonsClient({
      deviceData,
      deviceLoader: createOpenDeviceLoader(deviceData, vi.fn()),
      serverApi: { saveMediaButton: vi.fn().mockRejectedValue(new Error('No connection')) },
    });
    const request = { button: 'rewind' as const, action: { type: 'stopRun' as const } };

    await expect(mediaButtons.saveMediaButton(request)).rejects.toThrow('No connection');

    expect((await mediaButtons.readMediaButtons(signal)).rewind).toEqual({ type: 'doNothing' });
  });

  it('keeps a choice on the device when its page closes before the server answers', async () => {
    const isAsked = Promise.withResolvers<void>();
    const answer = Promise.withResolvers<void>();
    const origin = await startHttpServer(async (_request, response) => {
      isAsked.resolve();
      await answer.promise;
      const buttons = { ...firstMediaButtons, rewind: { type: 'skipTask' } };
      response.setHeader('Content-Type', 'application/json');
      response.end(JSON.stringify({ json: buttons }));
    });
    const deviceData = createOpenDeviceData(await openDeviceDatabase());
    const saved = Promise.withResolvers<void>();
    deviceData.subscribe(() => saved.resolve());
    const serverConnection = new ServerConnectionClient({
      serverOrigin: origin,
      requestTimeoutMilliseconds: 10_000,
      contractVersionCheck: new ContractVersionCheckClient(),
    });
    const mediaButtons = new DeviceMediaButtonsClient({
      deviceData,
      deviceLoader: createOpenDeviceLoader(deviceData, vi.fn()),
      serverApi: new MediaButtonsApiClient({ serverConnection }),
    });
    const page = await openMediaButtonsPage(mediaButtons);

    page.send({ type: 'chosen', button: 'rewind', action: { type: 'skipTask' } });
    await isAsked.promise;
    page.stop();
    answer.resolve();
    await saved.promise;

    expect((await mediaButtons.readMediaButtons(signal)).rewind).toEqual({ type: 'skipTask' });
  });

  it('keeps a new choice when an older copy from the server arrives after it, and takes the tasks of that copy', async () => {
    const deviceData = createOpenDeviceData(await openDeviceDatabase());
    const { store } = await deviceData.whenOpen();
    const answer = Promise.withResolvers<DeviceCopy>();
    const syncServer = new SyncServerClient({
      deviceData,
      serverApis: {
        ...new DeviceServerFake().apis,
        deviceCopyApi: { readCopy: () => answer.promise },
      },
      clock: { now: () => new Date('2026-12-17T08:00:00.000Z') },
    });
    const newButtons = { ...firstMediaButtons, rewind: { type: 'stopRun' as const } };
    const mediaButtons = new DeviceMediaButtonsClient({
      deviceData,
      deviceLoader: createOpenDeviceLoader(deviceData, vi.fn()),
      serverApi: { saveMediaButton: async () => newButtons },
    });

    const refresh = syncServer.refresh(signal);
    await mediaButtons.saveMediaButton({ button: 'rewind', action: { type: 'stopRun' } });
    answer.resolve({
      tasks: [toDeviceTask('a', 'Pay rent')],
      routines: [],
      taskViews: [],
      history: [],
      mediaButtons: firstMediaButtons,
    });
    await refresh;

    expect((await mediaButtons.readMediaButtons(signal)).rewind).toEqual({ type: 'stopRun' });
    expect(store.readTasks().map(task => task.title)).toEqual(['Pay rent']);
  });
});
