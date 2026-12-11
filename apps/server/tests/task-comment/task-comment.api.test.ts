import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

describe('task comment API', () => {
  it('adds two comments and lists them newest first', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Fix sink' } });
    const taskId = create.body.json.id;
    const first = await client
      .post('/rpc/taskComments/add')
      .send({ json: { taskId, text: '  Called the plumber  ' } });
    const second = await client
      .post('/rpc/taskComments/add')
      .send({ json: { taskId, text: 'Plumber comes Friday' } });
    const list = await client.post('/rpc/taskComments/list').send({ json: { taskId } });

    expect([first.status, second.status, list.status]).toEqual([200, 200, 200]);
    expect(first.body.json).toEqual({
      id: expect.any(String),
      createdAt: expect.any(String),
      text: 'Called the plumber',
    });
    expect(list.body.json).toEqual([second.body.json, first.body.json]);
  });

  it('edits a comment and reads back the new text', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Fix sink' } });
    const taskId = create.body.json.id;
    const add = await client
      .post('/rpc/taskComments/add')
      .send({ json: { taskId, text: 'Plumber comes Friday' } });
    const { id } = add.body.json;
    const edit = await client
      .post('/rpc/taskComments/edit')
      .send({ json: { taskId, id, text: 'Plumber comes Monday' } });
    const list = await client.post('/rpc/taskComments/list').send({ json: { taskId } });

    expect([add.status, edit.status, list.status]).toEqual([200, 200, 200]);
    expect(edit.body.json).toEqual({ ...add.body.json, text: 'Plumber comes Monday' });
    expect(list.body.json).toEqual([{ ...add.body.json, text: 'Plumber comes Monday' }]);
  });

  it('deletes a comment and lists only the other one', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Fix sink' } });
    const taskId = create.body.json.id;
    const kept = await client
      .post('/rpc/taskComments/add')
      .send({ json: { taskId, text: 'Called the plumber' } });
    const removed = await client
      .post('/rpc/taskComments/add')
      .send({ json: { taskId, text: 'Wrong number' } });
    const deleted = await client
      .post('/rpc/taskComments/delete')
      .send({ json: { taskId, id: removed.body.json.id } });
    const list = await client.post('/rpc/taskComments/list').send({ json: { taskId } });

    expect([deleted.status, list.status]).toEqual([200, 200]);
    expect(deleted.body.json).toEqual({});
    expect(list.body.json).toEqual([kept.body.json]);
  });

  it('refuses a blank comment and adds nothing', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Fix sink' } });
    const taskId = create.body.json.id;
    const add = await client.post('/rpc/taskComments/add').send({ json: { taskId, text: '   ' } });
    const list = await client.post('/rpc/taskComments/list').send({ json: { taskId } });

    expect([add.status, list.status]).toEqual([400, 200]);
    expect(list.body.json).toEqual([]);
  });

  it('refuses a comment on a missing task', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const add = await client.post('/rpc/taskComments/add').send({
      json: { taskId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', text: 'Called the plumber' },
    });

    expect(add.status).toBe(404);
    expect(add.body.json.code).toBe('NOT_FOUND');
  });

  it('records a comment edit and a deletion with the old text in the activity log', async () => {
    const client = openTaskApi(
      '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      new Date('2026-12-10T10:00:00.000Z')
    ).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Fix sink' } });
    const taskId = create.body.json.id;
    const add = await client
      .post('/rpc/taskComments/add')
      .send({ json: { taskId, text: 'Plumber comes Friday' } });
    const { id } = add.body.json;
    const edit = await client
      .post('/rpc/taskComments/edit')
      .send({ json: { taskId, id, text: 'Plumber comes Monday' } });
    const deleted = await client.post('/rpc/taskComments/delete').send({ json: { taskId, id } });
    const log = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect([add.status, edit.status, deleted.status, log.status]).toEqual([200, 200, 200, 200]);
    expect(log.body.json.slice(1)).toEqual([
      {
        id: expect.any(String),
        occurredAt: '2026-12-10T10:00:00.000Z',
        itemType: 'comment',
        itemId: id,
        eventType: 'edited',
        changes: { text: { old: 'Plumber comes Friday', new: 'Plumber comes Monday' } },
      },
      {
        id: expect.any(String),
        occurredAt: '2026-12-10T10:00:00.000Z',
        itemType: 'comment',
        itemId: id,
        eventType: 'deleted',
        changes: { text: { old: 'Plumber comes Monday', new: null } },
      },
    ]);
  });

  it('records no event when an edit keeps the same text', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Fix sink' } });
    const taskId = create.body.json.id;
    const add = await client
      .post('/rpc/taskComments/add')
      .send({ json: { taskId, text: 'Plumber comes Friday' } });
    const edit = await client
      .post('/rpc/taskComments/edit')
      .send({ json: { taskId, id: add.body.json.id, text: 'Plumber comes Friday ' } });
    const log = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect([edit.status, log.status]).toEqual([200, 200]);
    expect(log.body.json.map((event: { itemType: string }) => event.itemType)).toEqual(['task']);
  });
});
