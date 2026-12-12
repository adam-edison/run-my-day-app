import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';
import { createTestApp } from '../_fixtures/test-app.container';
import { toStepRequests } from '../_fixtures/task/step-requests';

describe('activity log API', () => {
  it('lists the events after a task is added, renamed, and deleted', async () => {
    const client = openTaskApi(
      '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      new Date('2026-12-10T10:00:00.000Z')
    ).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Pay rent' } });
    const { id } = create.body.json;
    const steps = toStepRequests(create.body.json.steps);
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Pay December rent',
        steps,
        due: null,
        repeat: null,
      },
    });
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
            new: [{ id: create.body.json.steps[0].id, title: 'Pay rent', estimateSeconds: 300 }],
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
            old: [{ id: create.body.json.steps[0].id, title: 'Pay rent', estimateSeconds: 300 }],
            new: null,
          },
        },
      },
    ]);
  });

  it('records each due date move with the old and new due date', async () => {
    const client = openTaskApi(
      '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      new Date('2026-12-10T10:00:00.000Z')
    ).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Submit form' } });
    const { id } = create.body.json;
    const steps = toStepRequests(create.body.json.steps);
    const firstMove = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Submit form',
        steps,
        due: { date: '2026-12-18', time: null },
        repeat: null,
      },
    });
    const secondMove = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Submit form',
        steps,
        due: { date: '2026-12-19', time: '17:00' },
        repeat: null,
      },
    });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect([firstMove.status, secondMove.status, list.status]).toEqual([200, 200, 200]);
    expect(list.body.json.slice(1)).toEqual([
      {
        id: expect.any(String),
        occurredAt: '2026-12-10T10:00:00.000Z',
        itemType: 'task',
        itemId: id,
        eventType: 'edited',
        changes: { due: { old: null, new: { date: '2026-12-18', time: null } } },
      },
      {
        id: expect.any(String),
        occurredAt: '2026-12-10T10:00:00.000Z',
        itemType: 'task',
        itemId: id,
        eventType: 'edited',
        changes: {
          due: {
            old: { date: '2026-12-18', time: null },
            new: { date: '2026-12-19', time: '17:00' },
          },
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
    const { id } = create.body.json;
    const steps = toStepRequests(create.body.json.steps);
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Pay rent',
        steps,
        due: null,
        repeat: null,
      },
    });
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
        due: null,
        repeat: null,
      },
    });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect([update.status, list.status]).toEqual([404, 200]);
    expect(list.body.json).toEqual([]);
  });

  it('lists a priority change as an edit with the old and new priority', async () => {
    const client = openTaskApi(
      '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      new Date('2026-12-10T16:00:00.000Z')
    ).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Fix sink' } });
    const { id, steps } = create.body.json;
    const stepRequests = [{ id: steps[0].id, title: 'Fix sink', estimateSeconds: 300 }];
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Fix sink',
        priority: 'urgent',
        steps: stepRequests,
        due: null,
        repeat: null,
      },
    });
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
