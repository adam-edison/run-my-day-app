import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('block API', () => {
  it('trims the name of a new block, and refuses a name without text', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');

    const created = await client.post('/rpc/blocks/create').send({ json: { name: ' Morning ' } });
    const refused = await client.post('/rpc/blocks/create').send({ json: { name: '   ' } });
    const list = await client.post('/rpc/blocks/list').send({ json: {} });

    expect(created.body.json).toMatchObject({
      name: 'Morning',
      isArchived: false,
      bufferMinutes: 0,
      isRepeating: false,
      entries: [],
    });
    expect(refused.status).toBe(400);
    expect(list.body.json).toEqual([created.body.json]);
  });

  it('adds a block once when the device sends the same creation twice', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const request = { name: 'Morning', operationId: '4b8f2a1c-6d3e-4f5a-9b7c-1d2e3f4a5b6c' };

    const first = await client.post('/rpc/blocks/create').send({ json: request });
    const second = await client.post('/rpc/blocks/create').send({ json: request });
    const list = await client.post('/rpc/blocks/list').send({ json: {} });

    expect(first.body.json.id).toBe(request.operationId);
    expect(second.body.json).toEqual(first.body.json);
    expect(list.body.json).toHaveLength(1);
  });

  it('refuses to add a block "sleep", and to rename "Evening" to "Sleep"', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const evening = await client.post('/rpc/blocks/create').send({ json: { name: 'Evening' } });

    const added = await client.post('/rpc/blocks/create').send({ json: { name: ' sleep ' } });
    const renamed = await client
      .post('/rpc/blocks/update')
      .send({ json: { id: evening.body.json.id, name: 'Sleep' } });

    const refusal = { code: 'CONFLICT', message: 'You already have a block named Sleep.' };
    expect([added.status, renamed.status]).toEqual([409, 409]);
    expect(added.body.json).toMatchObject(refusal);
    expect(renamed.body.json).toMatchObject(refusal);
  });

  it('refuses to add, rename, or restore a block when "Morning" has the name', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const archived = await client.post('/rpc/blocks/create').send({ json: { name: 'morning' } });
    await client.post('/rpc/blocks/archive').send({ json: { id: archived.body.json.id } });
    await client.post('/rpc/blocks/create').send({ json: { name: 'Morning' } });
    const evening = await client.post('/rpc/blocks/create').send({ json: { name: 'Evening' } });

    const added = await client.post('/rpc/blocks/create').send({ json: { name: ' MORNING ' } });
    const renamed = await client
      .post('/rpc/blocks/update')
      .send({ json: { id: evening.body.json.id, name: 'morning' } });
    const restored = await client
      .post('/rpc/blocks/restore')
      .send({ json: { id: archived.body.json.id } });

    const refusal = { code: 'CONFLICT', message: 'You already have a block named Morning.' };
    expect([added.status, renamed.status, restored.status]).toEqual([409, 409, 409]);
    expect(added.body.json).toMatchObject(refusal);
    expect(renamed.body.json).toMatchObject(refusal);
    expect(restored.body.json).toMatchObject(refusal);
  });

  it('refuses to edit an archived block, and saves the edit once it is restored', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const created = await client.post('/rpc/blocks/create').send({ json: { name: 'Morning' } });
    const { id } = created.body.json;
    const edit = { json: { id, bufferMinutes: 10, isRepeating: true } };

    const archived = await client.post('/rpc/blocks/archive').send({ json: { id } });
    const refused = await client.post('/rpc/blocks/update').send(edit);
    const restored = await client.post('/rpc/blocks/restore').send({ json: { id } });
    const saved = await client.post('/rpc/blocks/update').send(edit);

    expect(archived.body.json).toMatchObject({ name: 'Morning', isArchived: true });
    expect(refused.status).toBe(423);
    expect(refused.body.json).toMatchObject({
      code: 'LOCKED',
      message: 'An archived block cannot be edited until it is restored.',
    });
    expect(restored.body.json).toMatchObject({ name: 'Morning', isArchived: false });
    expect(saved.body.json).toMatchObject({ bufferMinutes: 10, isRepeating: true });
  });

  it('refuses a buffer of 241 minutes and an item without a routine or a view', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const created = await client.post('/rpc/blocks/create').send({ json: { name: 'Morning' } });
    const { id } = created.body.json;
    const entry = { id: 'b1b2c3d4-0000-4000-8000-000000000001', taskViewId: null };

    const buffer = await client
      .post('/rpc/blocks/update')
      .send({ json: { id, bufferMinutes: 241 } });
    const emptyItem = await client
      .post('/rpc/blocks/update')
      .send({ json: { id, entryChanges: { added: [entry], deletedIds: [] } } });

    expect([buffer.status, emptyItem.status]).toEqual([400, 400]);
  });

  it('refuses a warning of 0 seconds and one of 95 years, and keeps the warning at 5 minutes', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const created = await client.post('/rpc/blocks/create').send({ json: { name: 'Morning' } });
    const { id } = created.body.json;

    const refused = await client
      .post('/rpc/blocks/update')
      .send({ json: { id, warningSeconds: 0 } });
    const tooLong = await client
      .post('/rpc/blocks/update')
      .send({ json: { id, warningSeconds: 3_000_000_000 } });
    const list = await client.post('/rpc/blocks/list').send({ json: {} });

    expect([refused.status, tooLong.status]).toEqual([400, 400]);
    expect(list.body.json).toMatchObject([{ announcesWarning: true, warningSeconds: 300 }]);
  });

  it('says that an unknown block is not found', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const id = '7c2e9a41-3b6d-4f8e-a1c5-9d0b2e4f6a83';

    const get = await client.post('/rpc/blocks/get').send({ json: { id } });
    const update = await client.post('/rpc/blocks/update').send({ json: { id, name: 'Work' } });
    const restore = await client.post('/rpc/blocks/restore').send({ json: { id } });

    expect([get.status, update.status, restore.status]).toEqual([404, 404, 404]);
  });
});
