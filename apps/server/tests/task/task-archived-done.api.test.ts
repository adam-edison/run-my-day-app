import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

describe('an archived Done task through the API', () => {
  it('keeps the done step of an archived Done task, brings it back Done, and resets it when restored to Ready', async () => {
    const client = openTaskApi('8a2d6f7b-4c9e-4dbf-9a51-6c7d8e9fa0b1').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Pay rent' } });
    const { id, steps } = create.body.json;
    const stepRequests = [
      { id: steps[0].id, title: 'Pay rent', estimateSeconds: 300, groupId: null },
    ];
    const completed = await client.post('/rpc/tasks/complete').send({ json: { id } });

    const archived = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Pay rent',
        status: 'archived',
        steps: stepRequests,
        due: null,
        repeat: null,
        editEventId: null,
      },
    });
    const undone = await client.post('/rpc/tasks/restoreProgress').send({
      json: {
        id,
        status: 'done',
        steps: [{ id: steps[0].id, status: 'done', timeSpentSeconds: 300 }],
        due: null,
        repeat: null,
        lastCompletedAt: completed.body.json.lastCompletedAt,
      },
    });
    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Pay rent',
        status: 'archived',
        steps: stepRequests,
        due: null,
        repeat: null,
        editEventId: null,
      },
    });
    const restored = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Pay rent',
        status: 'ready',
        steps: stepRequests,
        due: null,
        repeat: null,
        editEventId: null,
      },
    });

    expect(archived.body.json.task).toMatchObject({
      status: 'archived',
      steps: [{ status: 'done', timeSpentSeconds: 300 }],
    });
    expect(undone.body.json).toMatchObject({
      status: 'done',
      steps: [{ status: 'done', timeSpentSeconds: 300 }],
      lastCompletedAt: completed.body.json.lastCompletedAt,
    });
    expect(restored.body.json.task).toMatchObject({
      status: 'ready',
      steps: [{ status: 'ready', timeSpentSeconds: null }],
    });
  });
});
