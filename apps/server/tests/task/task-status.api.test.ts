import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

describe('task status API', () => {
  it('saves a chosen status and keeps it after reloading', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Paint walls' } });
    const { id } = create.body.json;
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        due: null,
        repeat: null,
        title: 'Paint walls',
        status: 'backlog',
        steps: [{ id: create.body.json.steps[0].id, title: 'Paint walls', estimateSeconds: 300 }],
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([create.status, update.status, get.status]).toEqual([200, 200, 200]);
    expect([create.body.json.status, update.body.json.status, get.body.json.status]).toEqual([
      'ready',
      'backlog',
      'backlog',
    ]);
  });

  it('refuses a change to Done by hand and keeps the Ready status', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Paint walls' } });
    const { id } = create.body.json;
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        due: null,
        repeat: null,
        title: 'Paint walls',
        status: 'done',
        steps: [{ id: create.body.json.steps[0].id, title: 'Paint walls', estimateSeconds: 300 }],
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([update.status, get.status]).toEqual([400, 200]);
    expect(update.body.json).toMatchObject({ code: 'DONE_BY_HAND' });
    expect(get.body.json.status).toBe('ready');
  });

  it('marks the only step done with its time spent and completes the task', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Buy stamps' } });
    const { id, steps } = create.body.json;
    const marked = await client.post('/rpc/tasks/markStepDone').send({
      json: {
        id,
        stepId: steps[0].id,
        timeSpentSeconds: 2100,
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([marked.status, get.status]).toEqual([200, 200]);
    expect(get.body.json).toEqual({
      ...create.body.json,
      status: 'done',
      steps: [
        {
          id: steps[0].id,
          title: 'Buy stamps',
          estimateSeconds: 300,
          status: 'done',
          timeSpentSeconds: 2100,
        },
      ],
    });
  });

  it('keeps a task open after one of its two steps is marked done with no time spent', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Clean kitchen' } });
    const { id, steps } = create.body.json;
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        due: null,
        repeat: null,
        title: 'Clean kitchen',
        steps: [
          { id: steps[0].id, title: 'Dishes', estimateSeconds: 600 },
          { title: 'Floor', estimateSeconds: 600 },
        ],
      },
    });
    const marked = await client.post('/rpc/tasks/markStepDone').send({
      json: {
        id,
        stepId: steps[0].id,
        timeSpentSeconds: null,
      },
    });

    expect([update.status, marked.status]).toEqual([200, 200]);
    expect(marked.body.json.status).toBe('ready');
    expect(
      marked.body.json.steps.map(
        (step: { title: string; status: string; timeSpentSeconds: number | null }) => [
          step.title,
          step.status,
          step.timeSpentSeconds,
        ]
      )
    ).toEqual([
      ['Dishes', 'done', null],
      ['Floor', 'ready', null],
    ]);
  });

  it('refuses to mark a step of another task done', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Buy stamps' } });
    const marked = await client.post('/rpc/tasks/markStepDone').send({
      json: {
        id: create.body.json.id,
        stepId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        timeSpentSeconds: 2100,
      },
    });

    expect(marked.status).toBe(404);
  });

  it('refuses a time spent of 2147483648 seconds and leaves the step Ready', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Buy stamps' } });
    const { id, steps } = create.body.json;
    const marked = await client.post('/rpc/tasks/markStepDone').send({
      json: { id, stepId: steps[0].id, timeSpentSeconds: 2147483648 },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([marked.status, get.status]).toEqual([400, 200]);
    expect(get.body.json.steps).toEqual(create.body.json.steps);
  });

  it('saves a new title for a Done task that sends its Done status', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Buy stamps' } });
    const { id, steps } = create.body.json;
    await client.post('/rpc/tasks/markStepDone').send({
      json: {
        id,
        stepId: steps[0].id,
        timeSpentSeconds: 2100,
      },
    });
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        due: null,
        repeat: null,
        title: 'Buy 10 stamps',
        status: 'done',
        steps: [{ id: steps[0].id, title: 'Buy stamps', estimateSeconds: 300 }],
      },
    });

    expect(update.status).toBe(200);
    expect([update.body.json.title, update.body.json.status]).toEqual(['Buy 10 stamps', 'done']);
  });

  it('completes a task when a save deletes its only step that is not done', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Clean kitchen' } });
    const { id, steps } = create.body.json;
    const twoSteps = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        due: null,
        repeat: null,
        title: 'Clean kitchen',
        status: 'ready',
        steps: [
          { id: steps[0].id, title: 'Dishes', estimateSeconds: 600 },
          { title: 'Floor', estimateSeconds: 600 },
        ],
      },
    });
    await client.post('/rpc/tasks/markStepDone').send({
      json: {
        id,
        stepId: steps[0].id,
        timeSpentSeconds: 540,
      },
    });
    const oneStep = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        due: null,
        repeat: null,
        title: 'Clean kitchen',
        status: 'ready',
        steps: [{ id: steps[0].id, title: 'Dishes', estimateSeconds: 600 }],
      },
    });

    expect([twoSteps.status, oneStep.status]).toEqual([200, 200]);
    expect(oneStep.body.json.status).toBe('done');
  });
});
