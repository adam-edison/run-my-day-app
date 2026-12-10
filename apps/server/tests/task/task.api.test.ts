import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';
import { createTestApp } from '../_fixtures/test-app.container';

describe('task API', () => {
  it('lists a task created through RPC', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Pay rent' } });
    const list = await client.post('/rpc/tasks/list').send({ json: {} });
    expect(create.status).toBe(200);
    expect(create.body.json).toEqual({
      id: expect.any(String),
      createdAt: expect.any(String),
      title: 'Pay rent',
    });
    expect({ status: list.status, tasks: list.body.json }).toEqual({
      status: 200,
      tasks: [create.body.json],
    });
  });

  it('refuses an empty title and leaves the list empty', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: '' } });
    const list = await client.post('/rpc/tasks/list').send({ json: {} });
    expect(create.status).toBe(400);
    expect(list.body.json).toEqual([]);
  });

  it('refuses task requests without a session', async () => {
    const client = request.agent(createTestApp()).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Pay rent' } });
    const list = await client.post('/rpc/tasks/list').send({ json: {} });
    expect([create.status, list.status]).toEqual([401, 401]);
  });

  it('refuses task requests without the CSRF header', async () => {
    const client = request.agent(createTestApp());
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Pay rent' } });
    const list = await client.post('/rpc/tasks/list').send({ json: {} });
    expect([create.status, list.status]).toEqual([403, 403]);
  });
});
