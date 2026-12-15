import { describe, expect, it } from 'vitest';

import { isCommentEvent, openTaskWithComments } from '../_fixtures/task/task-comment-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('task comment API', () => {
  it('adds "  Plumber says the valve is worn  " trimmed and lists the newest comment first', async () => {
    const { client, taskId } = await openTaskWithComments(userId);
    const first = await client
      .post('/rpc/taskComments/add')
      .send({ json: { taskId, text: '  Plumber says the valve is worn  ' } });
    const second = await client
      .post('/rpc/taskComments/add')
      .send({ json: { taskId, text: 'Bought a new valve' } });
    const list = await client.post('/rpc/taskComments/list').send({ json: { taskId } });

    expect([first.status, second.status, list.status]).toEqual([200, 200, 200]);
    expect(first.body.json).toEqual({
      id: expect.any(String),
      createdAt: expect.any(String),
      text: 'Plumber says the valve is worn',
    });
    expect(list.body.json).toEqual([second.body.json, first.body.json]);
  });

  it('refuses a comment with only spaces and adds nothing', async () => {
    const { client, taskId } = await openTaskWithComments(userId);
    const add = await client.post('/rpc/taskComments/add').send({ json: { taskId, text: '   ' } });
    const list = await client.post('/rpc/taskComments/list').send({ json: { taskId } });

    expect(add.status).toBe(400);
    expect(list.body.json).toEqual([]);
  });

  it('refuses to add a comment to a task that does not exist', async () => {
    const { client } = await openTaskWithComments(userId);
    const taskId = '0b7e7c2e-3f0f-4d55-9a49-6f1f0e7c2d10';
    const add = await client.post('/rpc/taskComments/add').send({ json: { taskId, text: 'Hi' } });
    const list = await client.post('/rpc/taskComments/list').send({ json: { taskId } });

    expect([add.status, list.status]).toEqual([404, 404]);
  });

  it('edits a comment, keeps its date, and records the old and new text', async () => {
    const { client, taskId } = await openTaskWithComments(userId);
    const add = await client
      .post('/rpc/taskComments/add')
      .send({ json: { taskId, text: 'Plumber says the valve is worn' } });
    const { id, createdAt } = add.body.json;

    const edit = await client
      .post('/rpc/taskComments/edit')
      .send({ json: { taskId, id, text: 'Plumber says the valve is old' } });
    const list = await client.post('/rpc/taskComments/list').send({ json: { taskId } });
    const log = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(edit.status).toBe(200);
    expect(list.body.json).toEqual([{ id, createdAt, text: 'Plumber says the valve is old' }]);
    expect(log.body.json.filter(isCommentEvent)).toEqual([
      {
        id: expect.any(String),
        occurredAt: '2026-12-10T10:00:00.000Z',
        itemType: 'comment',
        itemId: id,
        eventType: 'edited',
        changes: {
          text: { old: 'Plumber says the valve is worn', new: 'Plumber says the valve is old' },
        },
      },
    ]);
  });

  it('records no event when an edit saves the same text', async () => {
    const { client, taskId } = await openTaskWithComments(userId);
    const add = await client
      .post('/rpc/taskComments/add')
      .send({ json: { taskId, text: 'Bought a new valve' } });
    const { id } = add.body.json;

    const edit = await client
      .post('/rpc/taskComments/edit')
      .send({ json: { taskId, id, text: 'Bought a new valve ' } });
    const log = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(edit.status).toBe(200);
    expect(log.body.json.filter(isCommentEvent)).toEqual([]);
  });

  it('deletes a comment and records its old text', async () => {
    const { client, taskId } = await openTaskWithComments(userId);
    const add = await client
      .post('/rpc/taskComments/add')
      .send({ json: { taskId, text: 'Bought a new valve' } });
    const { id } = add.body.json;

    const deleted = await client.post('/rpc/taskComments/delete').send({ json: { taskId, id } });
    const deletedAgain = await client
      .post('/rpc/taskComments/delete')
      .send({ json: { taskId, id } });
    const list = await client.post('/rpc/taskComments/list').send({ json: { taskId } });
    const log = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect([deleted.status, deletedAgain.status]).toEqual([200, 404]);
    expect(list.body.json).toEqual([]);
    expect(log.body.json.filter(isCommentEvent)).toEqual([
      {
        id: expect.any(String),
        occurredAt: '2026-12-10T10:00:00.000Z',
        itemType: 'comment',
        itemId: id,
        eventType: 'deleted',
        changes: { text: { old: 'Bought a new valve', new: null } },
      },
    ]);
  });

  it('adds, edits, and deletes comments on a Done task', async () => {
    const { client, taskId } = await openTaskWithComments(userId);
    await client.post('/rpc/tasks/complete').send({ json: { id: taskId } });
    const add = await client
      .post('/rpc/taskComments/add')
      .send({ json: { taskId, text: 'Valve replaced' } });
    const { id } = add.body.json;
    const edit = await client
      .post('/rpc/taskComments/edit')
      .send({ json: { taskId, id, text: 'Valve replaced on Friday' } });
    const deleted = await client.post('/rpc/taskComments/delete').send({ json: { taskId, id } });

    expect([add.status, edit.status, deleted.status]).toEqual([200, 200, 200]);
  });
});
