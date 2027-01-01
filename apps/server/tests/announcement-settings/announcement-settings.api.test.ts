import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

import { openDevice, startListeningServer } from '../_fixtures/device-sync/listening-server';
import { openTaskApi } from '../_fixtures/task/task-api';
import { createTestApp } from '../_fixtures/test-app.container';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('announcement settings API', () => {
  it('starts with the free time announcement on, and keeps it off after a save', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');

    const first = await client.post('/rpc/deviceSync/readCopy').send({ json: {} });
    await client
      .post('/rpc/announcementSettings/save')
      .send({ json: { announcesFreeTime: false } });
    const second = await client.post('/rpc/deviceSync/readCopy').send({ json: {} });

    expect(first.body.json.announcementSettings).toEqual({ announcesFreeTime: true });
    expect(second.body.json.announcementSettings).toEqual({ announcesFreeTime: false });
  });

  it('keeps the newer choice of the laptop when the phone sends its older choice again', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const older = { announcesFreeTime: false, changeId: 'c1b2c3d4-0000-4000-8000-000000000031' };
    const newer = { announcesFreeTime: true, changeId: 'c1b2c3d4-0000-4000-8000-000000000032' };
    await client.post('/rpc/announcementSettings/save').send({ json: older });
    await client.post('/rpc/announcementSettings/save').send({ json: newer });

    const again = await client.post('/rpc/announcementSettings/save').send({ json: older });

    const copy = await client.post('/rpc/deviceSync/readCopy').send({ json: {} });
    expect(again.status).toBe(200);
    expect(copy.body.json.announcementSettings).toEqual({ announcesFreeTime: true });
  });

  it.each([
    { refused: 'a text instead of on or off', json: { announcesFreeTime: 'off' } },
    { refused: 'an empty change', json: {} },
  ])('refuses $refused', async ({ json }) => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');

    const save = await client.post('/rpc/announcementSettings/save').send({ json });

    expect(save.status).toBe(400);
  });

  it('refuses a save without a session', async () => {
    const client = request.agent(createTestApp()).set('X-CSRF-Token', 'orpc');

    const save = await client
      .post('/rpc/announcementSettings/save')
      .send({ json: { announcesFreeTime: false } });

    expect(save.status).toBe(401);
  });

  it('tells the laptop that the phone turned the announcement off', async () => {
    const origin = await startListeningServer();
    const phone = openDevice(origin, { userId, clientId: 'phone' });
    const laptop = openDevice(origin, { userId, clientId: 'laptop' });
    const signals = await laptop.watchChanges();

    await phone.send('announcementSettings/save', { announcesFreeTime: false });

    await vi.waitFor(() =>
      expect(signals).toEqual([{ type: 'alive' }, { type: 'changed', area: 'copy' }])
    );
  });
});
