import { describe, expect, it } from 'vitest';

import { ClockClientFake } from '../_fakes/clock/clock-client.fake';
import { openTaskApiWithClock } from '../_fixtures/task/task-api';

describe('restoring task progress through the API', () => {
  it('restores a step marked done, and its task, to the progress they had before', async () => {
    const clock = new ClockClientFake(new Date('2026-12-12T15:00:00.000Z'));
    const client = openTaskApiWithClock('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', clock).set(
      'X-CSRF-Token',
      'orpc'
    );
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Buy stamps' } });
    const { id } = create.body.json;
    const stepId = create.body.json.steps[0].id;
    await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId, timeSpentSeconds: 2100 } });

    const restored = await client.post('/rpc/tasks/restoreProgress').send({
      json: {
        id,
        status: 'ready',
        steps: [{ id: stepId, status: 'ready', timeSpentSeconds: null }],
      },
    });

    expect(restored.status).toBe(200);
    expect(restored.body.json).toMatchObject({
      status: 'ready',
      steps: [{ id: stepId, status: 'ready', timeSpentSeconds: null }],
    });
  });
});
