import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';
import { createTestApp } from '../_fixtures/test-app.container';

describe('activity log API', () => {
  it('lists the events after a task is added, renamed, and deleted', async () => {
    const client = openTaskApi(
      '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      new Date('2026-12-10T10:00:00.000Z')
    ).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Pay rent' } });
    const { id, steps } = create.body.json;
    const stepRequests = [{ id: steps[0].id, title: 'Pay rent', estimateSeconds: 300 }];
    const update = await client
      .post('/rpc/tasks/update')
      .send({ json: { id, title: 'Pay December rent', steps: stepRequests } });
    const deleted = await client.post('/rpc/tasks/delete').send({ json: { id } });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect([create.status, update.status, deleted.status, list.status]).toEqual([
      200, 200, 200, 200,
    ]);
    expect(list.body.json).toEqual([
      {
        id: expect.any(String),
        occurredAt: '2026-12-10T10:00:00.000Z',
        itemType: 'task',
        itemId: id,
        eventType: 'added',
        changes: {
          title: { old: null, new: 'Pay rent' },
          steps: {
            old: null,
            new: [
              {
                id: steps[0].id,
                title: 'Pay rent',
                estimateSeconds: 300,
                loopCount: 1,
                groupId: null,
              },
            ],
          },
        },
      },
      {
        id: expect.any(String),
        occurredAt: '2026-12-10T10:00:00.000Z',
        itemType: 'task',
        itemId: id,
        eventType: 'edited',
        changes: { title: { old: 'Pay rent', new: 'Pay December rent' } },
      },
      {
        id: expect.any(String),
        occurredAt: '2026-12-10T10:00:00.000Z',
        itemType: 'task',
        itemId: id,
        eventType: 'deleted',
        changes: {
          title: { old: 'Pay December rent', new: null },
          steps: {
            old: [
              {
                id: steps[0].id,
                title: 'Pay rent',
                estimateSeconds: 300,
                loopCount: 1,
                groupId: null,
              },
            ],
            new: null,
          },
          groups: { old: [], new: null },
        },
      },
    ]);
  });

  it('records no event when a save changes nothing', async () => {
    const client = openTaskApi(
      '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      new Date('2026-12-10T10:00:00.000Z')
    ).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Pay rent' } });
    const { id, steps } = create.body.json;
    const stepRequests = [{ id: steps[0].id, title: 'Pay rent', estimateSeconds: 300 }];
    const update = await client
      .post('/rpc/tasks/update')
      .send({ json: { id, title: 'Pay rent', steps: stepRequests } });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect([create.status, update.status, list.status]).toEqual([200, 200, 200]);
    expect(list.body.json.map((event: { eventType: string }) => event.eventType)).toEqual([
      'added',
    ]);
  });

  it('records no event for a rename of a missing task', async () => {
    const client = openTaskApi(
      '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      new Date('2026-12-10T10:00:00.000Z')
    ).set('X-CSRF-Token', 'orpc');
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Pay rent',
        steps: [{ title: 'Pay rent', estimateSeconds: 300 }],
      },
    });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect([update.status, list.status]).toEqual([404, 200]);
    expect(list.body.json).toEqual([]);
  });

  it('lists a status change, then a step marked done with its time and the task done', async () => {
    const client = openTaskApi(
      '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      new Date('2026-12-10T15:00:00.000Z')
    ).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Buy stamps' } });
    const { id, steps } = create.body.json;
    const stepRequests = [{ id: steps[0].id, title: 'Buy stamps', estimateSeconds: 300 }];
    const update = await client
      .post('/rpc/tasks/update')
      .send({ json: { id, title: 'Buy stamps', status: 'started', steps: stepRequests } });
    const marked = await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId: steps[0].id, timeSpentSeconds: 2100 } });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect([create.status, update.status, marked.status, list.status]).toEqual([
      200, 200, 200, 200,
    ]);
    expect(list.body.json.slice(1)).toEqual([
      {
        id: expect.any(String),
        occurredAt: '2026-12-10T15:00:00.000Z',
        itemType: 'task',
        itemId: id,
        eventType: 'statusChanged',
        changes: { status: { old: 'ready', new: 'started' } },
      },
      {
        id: expect.any(String),
        occurredAt: '2026-12-10T15:00:00.000Z',
        itemType: 'step',
        itemId: steps[0].id,
        eventType: 'statusChanged',
        changes: {
          status: { old: 'ready', new: 'done' },
          timeSpentSeconds: { old: null, new: 2100 },
        },
      },
      {
        id: expect.any(String),
        occurredAt: '2026-12-10T15:00:00.000Z',
        itemType: 'task',
        itemId: id,
        eventType: 'statusChanged',
        changes: { status: { old: 'started', new: 'done' } },
      },
    ]);
  });

  it('lists a priority change as an edit with the old and new priority', async () => {
    const client = openTaskApi(
      '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      new Date('2026-12-10T16:00:00.000Z')
    ).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Fix sink' } });
    const { id, steps } = create.body.json;
    const stepRequests = [{ id: steps[0].id, title: 'Fix sink', estimateSeconds: 300 }];
    const update = await client
      .post('/rpc/tasks/update')
      .send({ json: { id, title: 'Fix sink', priority: 'urgent', steps: stepRequests } });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect([create.status, update.status, list.status]).toEqual([200, 200, 200]);
    expect(list.body.json.slice(1)).toEqual([
      {
        id: expect.any(String),
        occurredAt: '2026-12-10T16:00:00.000Z',
        itemType: 'task',
        itemId: id,
        eventType: 'edited',
        changes: { priority: { old: 'none', new: 'urgent' } },
      },
    ]);
  });

  it('refuses to list the activity log without a session', async () => {
    const client = request.agent(createTestApp()).set('X-CSRF-Token', 'orpc');
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(list.status).toBe(401);
  });
});
