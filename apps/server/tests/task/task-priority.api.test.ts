import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

describe('task priority API', () => {
  it('creates a task with no priority', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Fix sink' } });
    const get = await client.post('/rpc/tasks/get').send({ json: { id: create.body.json.id } });

    expect([create.status, get.status]).toEqual([200, 200]);
    expect([create.body.json.priority, get.body.json.priority]).toEqual(['none', 'none']);
  });

  it('saves a priority change and reads it back', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Fix sink' } });
    const { id } = create.body.json;
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Fix sink',
        priority: 'urgent',
        steps: [{ id: create.body.json.steps[0].id, title: 'Fix sink', estimateSeconds: 300 }],
        due: null,
        repeat: null,
      },
    });
    const list = await client.post('/rpc/tasks/list').send({ json: {} });

    expect([update.status, list.status]).toEqual([200, 200]);
    expect([update.body.json.priority, list.body.json[0].priority]).toEqual(['urgent', 'urgent']);
  });

  it('refuses a priority outside the fixed set and keeps no priority', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Fix sink' } });
    const { id } = create.body.json;
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Fix sink',
        priority: 'critical',
        steps: [{ id: create.body.json.steps[0].id, title: 'Fix sink', estimateSeconds: 300 }],
        due: null,
        repeat: null,
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([update.status, get.status]).toEqual([400, 200]);
    expect(get.body.json.priority).toBe('none');
  });
});
