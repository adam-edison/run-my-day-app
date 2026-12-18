import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

describe('task status API after a step delete', () => {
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
        groups: [],
        steps: [
          {
            id: steps[0].id,
            title: 'Dishes',
            estimateSeconds: 600,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
          },
          { title: 'Floor', estimateSeconds: 600, loopCount: 1, waitForDone: false, groupId: null },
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
        groups: [],
        steps: [
          {
            id: steps[0].id,
            title: 'Dishes',
            estimateSeconds: 600,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
          },
        ],
      },
    });

    expect([twoSteps.status, oneStep.status]).toEqual([200, 200]);
    expect(oneStep.body.json.task.status).toBe('done');
  });
});
