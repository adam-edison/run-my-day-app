import { describe, expect, it } from 'vitest';

import { isCommentEvent, openTaskWithComments } from '../_fixtures/task/task-comment-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('task comment events and locks in the API', () => {
  it('keeps one added event with the last text for an add and an edit in one visit', async () => {
    const { client, taskId } = await openTaskWithComments(userId);
    const editEventId = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';
    const add = await client.post('/rpc/taskComments/add').send({
      json: {
        taskId,
        editEventId,
        text: 'Valve ordered',
        operationId: '0b1c2d3e-4f5a-4b6c-8d7e-9f0a1b2c3d4e',
      },
    });
    const { id } = add.body.json;
    await client
      .post('/rpc/taskComments/edit')
      .send({ json: { taskId, editEventId, id, text: 'Valve ordered, arrives Friday' } });
    const log = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(log.body.json.filter(isCommentEvent)).toEqual([
      {
        id: expect.any(String),
        occurredAt: '2026-12-10T10:00:00.000Z',
        itemType: 'comment',
        itemId: id,
        taskId,
        eventType: 'added',
        changes: { text: { old: null, new: 'Valve ordered, arrives Friday' } },
      },
    ]);
  });

  it('leaves no event for an add and a delete in one visit', async () => {
    const { client, taskId } = await openTaskWithComments(userId);
    const editEventId = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';
    const add = await client.post('/rpc/taskComments/add').send({
      json: {
        taskId,
        editEventId,
        text: 'Temporary note',
        operationId: '0b1c2d3e-4f5a-4b6c-8d7e-9f0a1b2c3d4e',
      },
    });
    await client
      .post('/rpc/taskComments/delete')
      .send({ json: { taskId, editEventId, id: add.body.json.id } });
    const log = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(log.body.json.filter(isCommentEvent)).toEqual([]);
  });

  it('records a deletion with the old text and the task for each comment of a deleted task', async () => {
    const { client, taskId } = await openTaskWithComments(userId);
    const worn = await client.post('/rpc/taskComments/add').send({
      json: {
        taskId,
        text: 'Plumber says the valve is worn',
        operationId: '0b1c2d3e-4f5a-4b6c-8d7e-9f0a1b2c3d4e',
      },
    });
    const ordered = await client.post('/rpc/taskComments/add').send({
      json: {
        taskId,
        text: 'Valve ordered',
        operationId: '1c2d3e4f-5a6b-4c7d-8e9f-0a1b2c3d4e5f',
      },
    });
    const deleted = await client.post('/rpc/tasks/delete').send({ json: { id: taskId } });
    const log = await client.post('/rpc/activityLog/list').send({ json: {} });
    const deletions = log.body.json
      .filter(isCommentEvent)
      .filter((event: { eventType: string }) => event.eventType === 'deleted');

    expect(deleted.status).toBe(200);
    expect(deletions).toEqual([
      {
        id: expect.any(String),
        occurredAt: '2026-12-10T10:00:00.000Z',
        itemType: 'comment',
        itemId: ordered.body.json.id,
        taskId,
        eventType: 'deleted',
        changes: { text: { old: 'Valve ordered', new: null } },
      },
      {
        id: expect.any(String),
        occurredAt: '2026-12-10T10:00:00.000Z',
        itemType: 'comment',
        itemId: worn.body.json.id,
        taskId,
        eventType: 'deleted',
        changes: { text: { old: 'Plumber says the valve is worn', new: null } },
      },
    ]);
  });

  it('refuses to add, edit, or delete a comment on a Done task', async () => {
    const { client, taskId } = await openTaskWithComments(userId);
    const add = await client.post('/rpc/taskComments/add').send({
      json: { taskId, text: 'Valve ordered', operationId: '0b1c2d3e-4f5a-4b6c-8d7e-9f0a1b2c3d4e' },
    });
    const { id } = add.body.json;
    await client.post('/rpc/tasks/complete').send({ json: { id: taskId } });

    const addOnDone = await client.post('/rpc/taskComments/add').send({
      json: {
        taskId,
        text: 'Valve replaced',
        operationId: '1c2d3e4f-5a6b-4c7d-8e9f-0a1b2c3d4e5f',
      },
    });
    const edit = await client
      .post('/rpc/taskComments/edit')
      .send({ json: { taskId, id, text: 'Valve replaced on Friday' } });
    const deleted = await client.post('/rpc/taskComments/delete').send({ json: { taskId, id } });
    const list = await client.post('/rpc/taskComments/list').send({ json: { taskId } });

    expect([addOnDone.status, edit.status, deleted.status]).toEqual([423, 423, 423]);
    expect(list.body.json).toEqual([add.body.json]);
  });
});
