import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

import { openDevice, startListeningServer } from '../_fixtures/device-sync/listening-server';
import { openTaskApi } from '../_fixtures/task/task-api';
import { createTestApp } from '../_fixtures/test-app.container';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('default sound API', () => {
  it('starts with Correct', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');

    const copy = await client.post('/rpc/deviceSync/readCopy').send({ json: {} });

    expect(copy.body.json.defaultSound).toEqual({ sound: 'correct' });
  });

  it('keeps the picked sound', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');

    await client.post('/rpc/defaultSound/save').send({ json: { sound: 'toast' } });
    const copy = await client.post('/rpc/deviceSync/readCopy').send({ json: {} });

    expect(copy.body.json.defaultSound).toEqual({ sound: 'toast' });
  });

  it('keeps the newer pick of the laptop when the phone sends its older pick again', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const olderPick = { sound: 'magic', changeId: 'c1b2c3d4-0000-4000-8000-000000000021' };
    const newerPick = { sound: 'toast', changeId: 'c1b2c3d4-0000-4000-8000-000000000022' };
    await client.post('/rpc/defaultSound/save').send({ json: olderPick });
    await client.post('/rpc/defaultSound/save').send({ json: newerPick });

    const again = await client.post('/rpc/defaultSound/save').send({ json: olderPick });

    const copy = await client.post('/rpc/deviceSync/readCopy').send({ json: {} });
    expect(again.status).toBe(200);
    expect(copy.body.json.defaultSound).toEqual({ sound: 'toast' });
  });

  it.each([
    { refused: 'a sound that the app does not have', request: { sound: 'whistle' } },
    { refused: 'a volume, which stays on the device', request: { volume: 50 } },
    { refused: 'a sound with a volume', request: { sound: 'toast', volume: 50 } },
    { refused: 'an empty change', request: {} },
  ])('refuses $refused and keeps Correct', async ({ request: json }) => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');

    const save = await client.post('/rpc/defaultSound/save').send({ json });
    const copy = await client.post('/rpc/deviceSync/readCopy').send({ json: {} });

    expect(save.status).toBe(400);
    expect(copy.body.json.defaultSound).toEqual({ sound: 'correct' });
  });

  it('refuses a save without a session', async () => {
    const client = request.agent(createTestApp()).set('X-CSRF-Token', 'orpc');

    const save = await client.post('/rpc/defaultSound/save').send({ json: { sound: 'toast' } });

    expect(save.status).toBe(401);
  });

  it('tells the laptop that the phone picked another sound', async () => {
    const origin = await startListeningServer();
    const phone = openDevice(origin, { userId, clientId: 'phone' });
    const laptop = openDevice(origin, { userId, clientId: 'laptop' });
    const signals = await laptop.watchChanges();

    await phone.send('defaultSound/save', { sound: 'magic' });

    await vi.waitFor(() =>
      expect(signals).toEqual([{ type: 'alive' }, { type: 'changed', area: 'copy' }])
    );
  });
});
