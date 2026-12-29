import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('playlist API', () => {
  it('trims the name of a new playlist, and refuses a name without text', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');

    const created = await client
      .post('/rpc/playlists/create')
      .send({ json: { name: ' Kitchen ' } });
    const refused = await client.post('/rpc/playlists/create').send({ json: { name: '   ' } });
    const list = await client.post('/rpc/playlists/list').send({ json: {} });

    expect(created.body.json).toMatchObject({ name: 'Kitchen', isArchived: false, entries: [] });
    expect(refused.status).toBe(400);
    expect(list.body.json).toEqual([created.body.json]);
  });

  it('adds a playlist once when the device sends the same creation twice', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const request = { name: 'Kitchen', operationId: '4b8f2a1c-6d3e-4f5a-9b7c-1d2e3f4a5b6c' };

    const first = await client.post('/rpc/playlists/create').send({ json: request });
    const second = await client.post('/rpc/playlists/create').send({ json: request });
    const list = await client.post('/rpc/playlists/list').send({ json: {} });

    expect(first.body.json.id).toBe(request.operationId);
    expect(second.body.json).toEqual(first.body.json);
    expect(list.body.json).toHaveLength(1);
  });

  it('refuses to edit an archived playlist, and saves the edit once it is restored', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const created = await client.post('/rpc/playlists/create').send({ json: { name: 'Kitchen' } });
    const { id } = created.body.json;
    const edit = { json: { id, name: 'Cooking' } };

    const archived = await client.post('/rpc/playlists/archive').send({ json: { id } });
    const refused = await client.post('/rpc/playlists/update').send(edit);
    const restored = await client.post('/rpc/playlists/restore').send({ json: { id } });
    const saved = await client.post('/rpc/playlists/update').send(edit);

    expect(archived.body.json).toMatchObject({ name: 'Kitchen', isArchived: true });
    expect(refused.status).toBe(423);
    expect(refused.body.json).toMatchObject({
      code: 'LOCKED',
      message: 'An archived playlist cannot be edited until it is restored.',
    });
    expect(restored.body.json).toMatchObject({ name: 'Kitchen', isArchived: false });
    expect(saved.body.json).toMatchObject({ name: 'Cooking', isArchived: false });
  });

  it('refuses an order that the app does not know', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const created = await client.post('/rpc/playlists/create').send({ json: { name: 'Kitchen' } });
    const { id } = created.body.json;

    const refused = await client
      .post('/rpc/playlists/update')
      .send({ json: { id, order: 'backwards' } });
    const get = await client.post('/rpc/playlists/get').send({ json: { id } });

    expect(refused.status).toBe(400);
    expect(get.body.json.order).toBe('inOrder');
  });

  it('records no history for a playlist that is added, renamed, and archived', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const created = await client.post('/rpc/playlists/create').send({ json: { name: 'Kitchen' } });
    const { id } = created.body.json;

    await client.post('/rpc/playlists/update').send({ json: { id, name: 'Cooking' } });
    await client.post('/rpc/playlists/archive').send({ json: { id } });
    const history = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(history.body.json).toEqual([]);
  });

  it('says that an unknown playlist is not found', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const id = '7c2e9a41-3b6d-4f8e-a1c5-9d0b2e4f6a83';

    const get = await client.post('/rpc/playlists/get').send({ json: { id } });
    const update = await client.post('/rpc/playlists/update').send({ json: { id, name: 'Focus' } });

    expect([get.status, update.status]).toEqual([404, 404]);
  });
});
