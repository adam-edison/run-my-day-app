import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

describe('step save API', () => {
  it('refuses a save that repeats a step ID and keeps the task steps', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Dishes' } });
    const { id, steps } = create.body.json;
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Dishes',
        steps: [
          { id: steps[0].id, title: 'Dishes', estimateSeconds: 300 },
          { id: steps[0].id, title: 'Dishes again', estimateSeconds: 300 },
        ],
        due: null,
        repeat: null,
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([update.status, get.status]).toEqual([400, 200]);
    expect(update.body.json).toMatchObject({ code: 'STEP_IDS_REPEATED' });
    expect(get.body.json.steps).toEqual(create.body.json.steps);
  });

  it('saves a step that has the ID of another task as a new step and keeps the other task', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const dishes = await client.post('/rpc/tasks/create').send({ json: { title: 'Dishes' } });
    const rent = await client.post('/rpc/tasks/create').send({ json: { title: 'Pay rent' } });
    const rentStepId = rent.body.json.steps[0].id;
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id: dishes.body.json.id,
        title: 'Dishes',
        steps: [
          { id: dishes.body.json.steps[0].id, title: 'Dishes', estimateSeconds: 300 },
          { id: rentStepId, title: 'Dry', estimateSeconds: 600 },
        ],
        due: null,
        repeat: null,
      },
    });
    const list = await client.post('/rpc/tasks/list').send({ json: {} });

    expect([update.status, list.status]).toEqual([200, 200]);
    expect(list.body.json[0].steps).toEqual([
      dishes.body.json.steps[0],
      {
        id: expect.not.stringMatching(rentStepId),
        title: 'Dry',
        estimateSeconds: 600,
        status: 'ready',
        timeSpentSeconds: null,
      },
    ]);
    expect(list.body.json[1]).toEqual(rent.body.json);
  });

  it('saves a step with an ID that no step has as a new step with a new ID', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Dishes' } });
    const { id } = create.body.json;
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Dishes',
        steps: [
          { id: '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d', title: 'Counters', estimateSeconds: 300 },
        ],
        due: null,
        repeat: null,
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([update.status, get.status]).toEqual([200, 200]);
    expect(get.body.json.steps).toEqual([
      {
        id: expect.not.stringMatching('9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d'),
        title: 'Counters',
        estimateSeconds: 300,
        status: 'ready',
        timeSpentSeconds: null,
      },
    ]);
  });

  it('refuses a step estimate of 2147483648 seconds and keeps the task steps', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Dishes' } });
    const { id, steps } = create.body.json;
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Dishes',
        steps: [{ id: steps[0].id, title: 'Dishes', estimateSeconds: 2147483648 }],
        due: null,
        repeat: null,
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([update.status, get.status]).toEqual([400, 200]);
    expect(get.body.json.steps).toEqual(create.body.json.steps);
  });
});
