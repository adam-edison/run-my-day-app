import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

describe('locked done steps through the API', () => {
  it('refuses a save that renames a done step, and accepts one that deletes it', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Clean kitchen' } });
    const { id } = create.body.json;
    const dishesId = create.body.json.steps[0].id;
    const countersId = '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7';
    const twoSteps = [
      { id: dishesId, title: 'Dishes', estimateSeconds: 600, groupId: null },
      { id: countersId, title: 'Counters', estimateSeconds: 300, groupId: null },
    ];
    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Clean kitchen',
        steps: twoSteps,
        due: null,
        repeat: null,
        editEventId: null,
      },
    });
    await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId: dishesId, timeSpentSeconds: 720 } });

    const renamed = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Clean kitchen',
        groups: [],
        steps: [{ ...twoSteps[0], title: 'Wash dishes' }, twoSteps[1]],
        due: null,
        repeat: null,
        editEventId: null,
      },
    });
    const openRenamed = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Clean kitchen',
        groups: [],
        steps: [twoSteps[0], { ...twoSteps[1], title: 'Wipe counters' }],
        due: null,
        repeat: null,
        editEventId: null,
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });
    const deleted = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Clean kitchen',
        groups: [],
        steps: [twoSteps[1]],
        due: null,
        repeat: null,
        editEventId: null,
      },
    });

    expect([renamed.status, openRenamed.status, deleted.status]).toEqual([409, 200, 200]);
    expect(get.body.json.steps).toMatchObject([
      { id: dishesId, title: 'Dishes', status: 'done', timeSpentSeconds: 720 },
      { id: countersId, title: 'Wipe counters', status: 'ready' },
    ]);
    expect(deleted.body.json.task.steps).toMatchObject([{ id: countersId, title: 'Counters' }]);
  });
});
