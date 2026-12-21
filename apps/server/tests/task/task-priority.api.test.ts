import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

describe('task priority API', () => {
  it('gives a new task no priority', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Call the bank' } });
    const get = await client.post('/rpc/tasks/get').send({ json: { id: create.body.json.id } });

    expect([create.status, get.status]).toEqual([200, 200]);
    expect([create.body.json.priority, get.body.json.priority]).toEqual(['none', 'none']);
  });

  it('saves the Urgent priority and reads it back', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Call the bank' } });
    const { id, steps } = create.body.json;
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Call the bank',
        priority: 'urgent',
        groups: [],
        steps: [{ id: steps[0].id, title: 'Call the bank', estimateSeconds: 300, groupId: null }],
        due: null,
        repeat: null,
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([update.status, get.status]).toEqual([200, 200]);
    expect([update.body.json.task.priority, get.body.json.priority]).toEqual(['urgent', 'urgent']);
  });

  it('refuses a priority outside the fixed set and keeps no priority', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Call the bank' } });
    const { id, steps } = create.body.json;
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Call the bank',
        priority: 'critical',
        groups: [],
        steps: [{ id: steps[0].id, title: 'Call the bank', estimateSeconds: 300, groupId: null }],
        due: null,
        repeat: null,
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([update.status, get.status]).toEqual([400, 200]);
    expect(get.body.json.priority).toBe('none');
  });

  it('keeps the priority when a save leaves it out and when a step is marked done', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Call the bank' } });
    const { id, steps } = create.body.json;
    const stepRequests = [
      { id: steps[0].id, title: 'Call the bank', estimateSeconds: 300, groupId: null },
    ];
    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Call the bank',
        priority: 'high',
        steps: stepRequests,
        due: null,
        repeat: null,
      },
    });
    const rename = await client.post('/rpc/tasks/update').send({
      json: { id, title: 'Call the bank today', steps: stepRequests, due: null, repeat: null },
    });
    const marked = await client.post('/rpc/tasks/markStepDone').send({
      json: { id, stepId: steps[0].id, timeSpentSeconds: null },
    });

    expect([rename.status, marked.status]).toEqual([200, 200]);
    expect([rename.body.json.task.priority, marked.body.json.priority]).toEqual(['high', 'high']);
  });

  it('records a priority change as a task edit in the activity log', async () => {
    const client = openTaskApi(
      '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      new Date('2026-12-15T16:00:00.000Z')
    ).set('X-CSRF-Token', 'orpc');
    const create = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Call the bank' } });
    const { id, steps } = create.body.json;
    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Call the bank',
        priority: 'urgent',
        groups: [],
        steps: [{ id: steps[0].id, title: 'Call the bank', estimateSeconds: 300, groupId: null }],
        due: null,
        repeat: null,
      },
    });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(list.status).toBe(200);
    expect(list.body.json.at(-1)).toEqual({
      id: expect.any(String),
      occurredAt: '2026-12-15T16:00:00.000Z',
      itemType: 'task',
      itemId: id,
      eventType: 'edited',
      changes: { priority: { old: 'none', new: 'urgent' } },
    });
  });
});
