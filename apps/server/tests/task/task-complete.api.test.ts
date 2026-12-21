import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

describe('completing a task by hand through the API', () => {
  it('marks each open step done at its estimate, keeps a done step its time, and completes the task', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Clean kitchen' } });
    const { id } = create.body.json;
    const dishesId = create.body.json.steps[0].id;
    const countersId = '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7';
    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Clean kitchen',
        due: null,
        repeat: null,
        groups: [],
        steps: [
          { id: dishesId, title: 'Dishes', estimateSeconds: 600, groupId: null },
          { id: countersId, title: 'Counters', estimateSeconds: 300, groupId: null },
        ],
        editEventId: null,
      },
    });
    await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId: dishesId, timeSpentSeconds: 720 } });

    const completed = await client.post('/rpc/tasks/complete').send({ json: { id } });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([completed.status, get.status]).toEqual([200, 200]);
    expect(get.body.json).toMatchObject({
      status: 'done',
      steps: [
        { id: dishesId, title: 'Dishes', status: 'done', timeSpentSeconds: 720 },
        { id: countersId, title: 'Counters', status: 'done', timeSpentSeconds: 300 },
      ],
    });
  });

  it('refuses to complete a task that does not exist', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');

    const completed = await client
      .post('/rpc/tasks/complete')
      .send({ json: { id: '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7' } });

    expect(completed.status).toBe(404);
  });
});
