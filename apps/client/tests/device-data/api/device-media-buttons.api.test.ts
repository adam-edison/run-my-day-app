import { json } from 'node:stream/consumers';

import { firstMediaButtons } from '@run-my-day/core/media-buttons';
import { describe, expect, it, vi } from 'vitest';

import { ContractVersionCheckClient } from '../../../src/app-update/api/contract-version-check.client';
import { DeviceMediaButtonsClient } from '../../../src/device-data/api/device-media-buttons.client';
import { MediaButtonsApiClient } from '../../../src/media-buttons/api/media-buttons-api.client';
import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';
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

    await mediaButtons.saveMediaButton({ button: 'rewind', action: { type: 'stopRun' } }, signal);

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

    await expect(mediaButtons.saveMediaButton(request, signal)).rejects.toThrow('No connection');

    expect((await mediaButtons.readMediaButtons(signal)).rewind).toEqual({ type: 'doNothing' });
  });
});
