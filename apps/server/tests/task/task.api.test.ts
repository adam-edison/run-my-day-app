import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';
import { createTestApp } from '../_fixtures/test-app.container';
import { toStepRequests } from '../_fixtures/task/step-requests';

describe('task API', () => {
  it('lists a task created through RPC with one step that has the task title', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Pay rent' } });
    const list = await client.post('/rpc/tasks/list').send({ json: {} });

    expect(create.status).toBe(200);
    expect(create.body.json).toEqual({
      id: expect.any(String),
      createdAt: expect.any(String),
      title: 'Pay rent',
      status: 'ready',
      steps: [
        {
          id: expect.any(String),
          title: 'Pay rent',
          estimateSeconds: 300,
          status: 'ready',
          timeSpentSeconds: null,
        },
      ],
      due: null,
    });
    expect({ status: list.status, tasks: list.body.json }).toEqual({
      status: 200,
      tasks: [create.body.json],
    });
  });

  it('refuses an empty title and leaves the list empty', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: '' } });
    const list = await client.post('/rpc/tasks/list').send({ json: {} });

    expect(create.status).toBe(400);
    expect(list.body.json).toEqual([]);
  });

  it('gets a task and lists its trimmed title after renaming it', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Pay rent' } });
    const id = create.body.json.id;
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: '  Pay December rent  ',
        steps: toStepRequests(create.body.json.steps),
        due: null,
        editEventId: null,
      },
    });
    const list = await client.post('/rpc/tasks/list').send({ json: {} });

    const renamed = { ...create.body.json, title: 'Pay December rent' };
    expect([create.status, get.status, update.status, list.status]).toEqual([200, 200, 200, 200]);
    expect(get.body.json).toEqual({ ...create.body.json, title: 'Pay rent' });
    expect(update.body.json).toEqual({ task: renamed, editEventId: expect.any(String) });
    expect(list.body.json).toEqual([renamed]);
  });

  it('removes a deleted task from the list and refuses to get it again', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Pay rent' } });
    const id = create.body.json.id;
    const deleted = await client.post('/rpc/tasks/delete').send({ json: { id } });
    const list = await client.post('/rpc/tasks/list').send({ json: {} });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([create.status, deleted.status, list.status, get.status]).toEqual([200, 200, 200, 404]);
    expect(deleted.body.json).toEqual({});
    expect(list.body.json).toEqual([]);
    expect(get.body.json).toMatchObject({ code: 'NOT_FOUND' });
  });

  it('refuses task requests without a session', async () => {
    const client = request.agent(createTestApp()).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Pay rent' } });
    const list = await client.post('/rpc/tasks/list').send({ json: {} });

    expect([create.status, list.status]).toEqual([401, 401]);
  });

  it('refuses signed-in task requests without the CSRF header and leaves the list empty', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Pay rent' } });
    const list = await client.post('/rpc/tasks/list').send({ json: {} });
    const confirmed = await client
      .post('/rpc/tasks/list')
      .set('X-CSRF-Token', 'orpc')
      .send({ json: {} });

    expect([create.status, list.status, confirmed.status]).toEqual([403, 403, 200]);
    expect(confirmed.body.json).toEqual([]);
  });

  it('saves added and reordered steps and keeps the ID of each kept step', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Clean kitchen' } });
    const { id } = create.body.json;
    const steps = toStepRequests(create.body.json.steps);
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Clean kitchen',
        steps: [{ title: 'Floor', estimateSeconds: 300 }, ...steps],
        due: null,
        editEventId: null,
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([create.status, update.status, get.status]).toEqual([200, 200, 200]);
    expect(get.body.json.steps).toEqual([
      {
        id: expect.any(String),
        title: 'Floor',
        estimateSeconds: 300,
        status: 'ready',
        timeSpentSeconds: null,
      },
      {
        id: create.body.json.steps[0].id,
        title: 'Clean kitchen',
        estimateSeconds: 300,
        status: 'ready',
        timeSpentSeconds: null,
      },
    ]);
  });

  it('saves a due date with a due time and reads both back', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Submit form' } });
    const { id } = create.body.json;
    const steps = toStepRequests(create.body.json.steps);
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Submit form',
        steps,
        due: { date: '2026-12-18', time: '17:00' },
        editEventId: null,
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });
    const list = await client.post('/rpc/tasks/list').send({ json: {} });

    expect([create.status, update.status, get.status, list.status]).toEqual([200, 200, 200, 200]);
    expect(get.body.json.due).toEqual({ date: '2026-12-18', time: '17:00' });
    expect(list.body.json.map((task: { due: unknown }) => task.due)).toEqual([
      { date: '2026-12-18', time: '17:00' },
    ]);
  });

  it('clears a saved due date', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Submit form' } });
    const { id } = create.body.json;
    const steps = toStepRequests(create.body.json.steps);
    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Submit form',
        steps,
        due: { date: '2026-12-18', time: null },
        editEventId: null,
      },
    });
    const cleared = await client
      .post('/rpc/tasks/update')
      .send({ json: { id, title: 'Submit form', steps, due: null, editEventId: null } });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([cleared.status, get.status]).toEqual([200, 200]);
    expect(get.body.json.due).toBeNull();
  });

  it('refuses a due date that is not a calendar date and keeps the task without one', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Submit form' } });
    const { id } = create.body.json;
    const steps = toStepRequests(create.body.json.steps);
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Submit form',
        steps,
        due: { date: '2026-02-30', time: null },
        editEventId: null,
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([update.status, get.status]).toEqual([400, 200]);
    expect(get.body.json.due).toBeNull();
  });

  it('refuses to save a task with no steps and keeps its step', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Pay rent' } });
    const id = create.body.json.id;
    const update = await client
      .post('/rpc/tasks/update')
      .send({ json: { id, title: 'Pay rent', steps: [], due: null, editEventId: null } });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([update.status, get.status]).toEqual([400, 200]);
    expect(get.body.json.steps).toEqual(create.body.json.steps);
  });
});
