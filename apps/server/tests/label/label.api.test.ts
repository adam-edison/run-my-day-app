import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const homeId = 'b1b2c3d4-0000-4000-8000-000000000001';
const workId = 'b1b2c3d4-0000-4000-8000-000000000002';

describe('label API', () => {
  it('trims the name of a new tag, and refuses a name without text and an unknown color', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const tag = { kind: 'tag', color: 'red', operationId: homeId };
    const create = '/rpc/labels/create';

    const created = await client.post(create).send({ json: { ...tag, name: ' Home ' } });
    const blank = await client.post(create).send({ json: { ...tag, name: '  ' } });
    const pink = await client.post(create).send({ json: { ...tag, name: 'Work', color: 'pink' } });
    const list = await client.post('/rpc/labels/list').send({ json: {} });

    expect([created.status, blank.status, pink.status]).toEqual([200, 400, 400]);
    expect(list.body.json).toEqual([expect.objectContaining({ id: homeId, name: 'Home' })]);
  });

  it('adds a tag once when the device sends the same creation twice', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const json = { kind: 'tag', name: 'Home', color: 'red', operationId: homeId };

    await client.post('/rpc/labels/create').send({ json });
    const second = await client.post('/rpc/labels/create').send({ json });
    const list = await client.post('/rpc/labels/list').send({ json: {} });

    expect(second.status).toBe(200);
    expect(list.body.json).toHaveLength(1);
  });

  it('refuses the phone’s move of Work into Home after the laptop moved Home into Work', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const tag = { kind: 'tag', color: 'red' };
    const move = '/rpc/labels/move';
    const home = { ...tag, name: 'Home', operationId: homeId };
    const work = { ...tag, name: 'Work', operationId: workId };
    await client.post('/rpc/labels/create').send({ json: home });
    await client.post('/rpc/labels/create').send({ json: work });

    const laptop = await client
      .post(move)
      .send({ json: { id: homeId, parentId: workId, afterId: null } });
    const phone = await client
      .post(move)
      .send({ json: { id: workId, parentId: homeId, afterId: null } });
    const list = await client.post('/rpc/labels/list').send({ json: {} });

    expect([laptop.status, phone.status]).toEqual([200, 409]);
    expect(list.body.json).toEqual([
      expect.objectContaining({ name: 'Work', parentId: null }),
      expect.objectContaining({ name: 'Home', parentId: workId }),
    ]);
  });

  it('keeps Calls of the laptop on "Call bank" after the phone adds its own Calls and deletes it', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const calls = { kind: 'tag', name: 'Calls', color: 'red' };
    const laptopId = 'b1b2c3d4-0000-4000-8000-000000000003';
    const phoneId = 'b1b2c3d4-0000-4000-8000-000000000004';
    const create = '/rpc/labels/create';
    await client.post(create).send({ json: { ...calls, operationId: laptopId } });
    const task = { title: 'Call bank', tagIds: [laptopId] };
    await client.post('/rpc/tasks/create').send({ json: task });

    await client.post(create).send({ json: { ...calls, operationId: phoneId } });
    const deleted = await client.post('/rpc/labels/delete').send({ json: { id: phoneId } });
    const labels = await client.post('/rpc/labels/list').send({ json: {} });
    const tasks = await client.post('/rpc/tasks/list').send({ json: {} });

    expect(deleted.status).toBe(200);
    expect(labels.body.json).toEqual([expect.objectContaining({ id: laptopId, name: 'Calls' })]);
    expect(tasks.body.json).toEqual([
      expect.objectContaining({ title: 'Call bank', tagIds: [laptopId] }),
    ]);
  });

  it('records the add, the rename, and the delete of a tag, and keeps the old name in the edit of a task', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const task = await client.post('/rpc/tasks/create').send({ json: { title: 'Water plants' } });
    const tag = { kind: 'tag', name: 'Watering', color: 'red', operationId: homeId };
    await client.post('/rpc/labels/create').send({ json: tag });

    await client.post('/rpc/tasks/update').send({
      json: {
        id: task.body.json.id,
        tagChanges: { addedIds: [homeId], removedIds: [] },
        editEventId: null,
      },
    });
    await client.post('/rpc/labels/update').send({ json: { id: homeId, name: 'Plants' } });
    await client.post('/rpc/labels/delete').send({ json: { id: homeId } });
    const history = await client.post('/rpc/activityLog/list').send({ json: {} });

    const events = history.body.json.filter(
      ({ eventType, itemType }: { eventType: string; itemType: string }) =>
        itemType === 'tag' || eventType === 'edited'
    );
    expect(events).toHaveLength(4);
    expect(events).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          itemType: 'tag',
          eventType: 'added',
          changes: { name: { old: null, new: 'Watering' } },
        }),
        expect.objectContaining({
          itemType: 'task',
          changes: { tags: { old: [], new: ['Watering'] } },
        }),
        expect.objectContaining({
          itemType: 'tag',
          eventType: 'edited',
          changes: { name: { old: 'Watering', new: 'Plants' } },
        }),
        expect.objectContaining({
          itemType: 'tag',
          eventType: 'deleted',
          changes: { name: { old: 'Plants', new: null } },
        }),
      ])
    );
  });
});
