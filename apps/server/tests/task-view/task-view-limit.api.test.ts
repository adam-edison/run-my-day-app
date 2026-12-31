import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('the limit of a task view through the API', () => {
  it('saves a limit of 25 minutes, and keeps it when an update names no limit', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/taskViews/create').send({ json: { name: 'Email' } });
    const { id } = create.body.json;
    const filter = { type: 'group', match: 'all', conditions: [] };
    const limit = { unit: 'minutes', count: 25 };

    const limited = await client
      .post('/rpc/taskViews/update')
      .send({ json: { id, filter, sorts: [], limit } });
    const unnamed = await client
      .post('/rpc/taskViews/update')
      .send({ json: { id, filter, sorts: [] } });
    const removed = await client
      .post('/rpc/taskViews/update')
      .send({ json: { id, filter, sorts: [], limit: null } });

    expect(limited.body.json.limit).toEqual({ unit: 'minutes', count: 25 });
    expect(unnamed.body.json.limit).toEqual({ unit: 'minutes', count: 25 });
    expect(removed.body.json.limit).toBeNull();
  });

  it('refuses a limit of 0 tasks and keeps the view without a limit', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/taskViews/create').send({ json: { name: 'Email' } });
    const { id } = create.body.json;

    const update = await client.post('/rpc/taskViews/update').send({
      json: {
        id,
        filter: { type: 'group', match: 'all', conditions: [] },
        sorts: [],
        limit: { unit: 'tasks', count: 0 },
      },
    });
    const get = await client.post('/rpc/taskViews/get').send({ json: { id } });

    expect(update.status).toBe(400);
    expect(get.body.json.limit).toBeNull();
  });
});
