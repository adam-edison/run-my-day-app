import { describe, expect, it } from 'vitest';

import { createTaskThroughApi } from '../_fixtures/task/task-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('step save refusals through the API', () => {
  it('refuses a save that repeats a step ID and keeps the steps', async () => {
    const { client, task } = await createTaskThroughApi(userId, 'Clean kitchen');
    const stepId = task.steps[0].id;

    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id: task.id,
        title: 'Clean kitchen',
        due: null,
        repeat: null,
        groups: [],
        steps: [
          { id: stepId, title: 'Dishes', estimateSeconds: 600, groupId: null },
          { id: stepId, title: 'Counters', estimateSeconds: 300, groupId: null },
        ],
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id: task.id } });

    expect(update.status).toBe(400);
    expect(update.body.json.data.issues).toEqual([
      expect.objectContaining({ path: ['steps'], message: 'Each step can appear once.' }),
    ]);
    expect(get.body.json.steps).toEqual(task.steps);
  });

  it('refuses an estimate of 2,147,483,648 seconds and keeps the steps', async () => {
    const { client, task } = await createTaskThroughApi(userId, 'Write the report');

    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id: task.id,
        title: 'Write the report',
        due: null,
        repeat: null,
        groups: [],
        steps: [
          {
            id: task.steps[0].id,
            title: 'Write the report',
            estimateSeconds: 2_147_483_648,
            groupId: null,
          },
        ],
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id: task.id } });

    expect(update.status).toBe(400);
    expect(get.body.json.steps).toEqual(task.steps);
  });

  it('refuses 2,147,483,648 seconds of time spent on a step marked done and accepts 1 second less', async () => {
    const { client, task } = await createTaskThroughApi(userId, 'Write the report');
    const stepId = task.steps[0].id;

    const tooLong = await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id: task.id, stepId, timeSpentSeconds: 2_147_483_648 } });
    const afterRefusal = await client.post('/rpc/tasks/get').send({ json: { id: task.id } });
    const longest = await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id: task.id, stepId, timeSpentSeconds: 2_147_483_647 } });

    expect([tooLong.status, longest.status]).toEqual([400, 200]);
    expect(afterRefusal.body.json.steps).toEqual(task.steps);
    expect(longest.body.json.steps[0]).toMatchObject({
      status: 'done',
      timeSpentSeconds: 2_147_483_647,
    });
  });

  it('refuses to restore a time spent of 2,147,483,648 seconds and keeps the steps', async () => {
    const { client, task } = await createTaskThroughApi(userId, 'Write the report');

    const restore = await client.post('/rpc/tasks/restoreProgress').send({
      json: {
        id: task.id,
        status: 'done',
        steps: [{ id: task.steps[0].id, status: 'done', timeSpentSeconds: 2_147_483_648 }],
        due: null,
        repeat: null,
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id: task.id } });

    expect(restore.status).toBe(400);
    expect(get.body.json.steps).toEqual(task.steps);
  });
});
