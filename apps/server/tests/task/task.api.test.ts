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
      priority: 'none',
      categoryId: null,
      tagIds: [],
      lastCompletedAt: null,
      completionCount: 0,
      postponeCount: 0,
      notes: '',
      groups: [],
      steps: [
        {
          id: expect.any(String),
          title: 'Pay rent',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          runsInBackground: false,
          groupId: null,
          status: 'ready',
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
      due: null,
      repeat: null,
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
        repeat: null,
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

  it('keeps an archived task in the list, and restores it by choosing Ready', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Pay rent' } });
    const { id, steps } = create.body.json;
    const save = {
      id,
      title: 'Pay rent',
      groups: [],
      steps: [{ id: steps[0].id, title: 'Pay rent', estimateSeconds: 300, groupId: null }],
      due: null,
      repeat: null,
    };
    const archived = await client
      .post('/rpc/tasks/update')
      .send({ json: { ...save, status: 'archived' } });
    const list = await client.post('/rpc/tasks/list').send({ json: {} });
    const restored = await client
      .post('/rpc/tasks/update')
      .send({ json: { ...save, status: 'ready' } });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([archived.status, list.status, restored.status, get.status]).toEqual([
      200, 200, 200, 200,
    ]);
    expect(list.body.json).toEqual([{ ...create.body.json, status: 'archived' }]);
    expect(get.body.json).toEqual({ ...create.body.json, status: 'ready' });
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
        groups: [],
        steps: [
          { title: 'Floor', estimateSeconds: 300, loopCount: 1, waitForDone: false, groupId: null },
          ...steps,
        ],
        due: null,
        repeat: null,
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
        loopCount: 1,
        waitForDone: false,
        runsInBackground: false,
        groupId: null,
        status: 'ready',
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
      {
        id: create.body.json.steps[0].id,
        title: 'Clean kitchen',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        runsInBackground: false,
        groupId: null,
        status: 'ready',
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ]);
  });

  it('refuses to save a task with no steps and keeps its step', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Pay rent' } });
    const id = create.body.json.id;
    const update = await client.post('/rpc/tasks/update').send({
      json: { id, title: 'Pay rent', steps: [], due: null, repeat: null, editEventId: null },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([update.status, get.status]).toEqual([400, 200]);
    expect(get.body.json.steps).toEqual(create.body.json.steps);
  });
});
