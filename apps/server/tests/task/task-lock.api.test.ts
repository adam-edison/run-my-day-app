import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

describe('a Done or Canceled task through the API', () => {
  it('refuses a title change to a Canceled task, and saves it after the status is Ready', async () => {
    const client = openTaskApi('3b7e1a2c-9d4f-4e6a-8b0c-1d2e3f4a5b6c').set('X-CSRF-Token', 'orpc');
    const create = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Call the bank' } });
    const { id, steps } = create.body.json;
    const stepRequests = [
      { id: steps[0].id, title: 'Call the bank', estimateSeconds: 300, groupId: null },
    ];
    const canceled = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Call the bank',
        status: 'canceled',
        steps: stepRequests,
        due: null,
        repeat: null,
        editEventId: null,
      },
    });
    const renamedWhileCanceled = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Call the credit union',
        status: 'canceled',
        steps: stepRequests,
        due: null,
        repeat: null,
        editEventId: null,
      },
    });
    const keptTitle = await client.post('/rpc/tasks/get').send({ json: { id } });
    const ready = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Call the bank',
        status: 'ready',
        steps: stepRequests,
        due: null,
        repeat: null,
        editEventId: null,
      },
    });
    const renamedWhenReady = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Call the credit union',
        status: 'ready',
        steps: stepRequests,
        due: null,
        repeat: null,
        editEventId: null,
      },
    });

    expect(canceled.status).toBe(200);
    expect(renamedWhileCanceled.status).toBe(423);
    expect(keptTitle.body.json).toMatchObject({ title: 'Call the bank', status: 'canceled' });
    expect(ready.status).toBe(200);
    expect(renamedWhenReady.status).toBe(200);
    expect(renamedWhenReady.body.json.task.title).toBe('Call the credit union');
  });

  it('refuses a status change that also edits a Canceled task in the same save', async () => {
    const client = openTaskApi('4c8f2b3d-0e5a-4f7b-9c1d-2e3f4a5b6c7d').set('X-CSRF-Token', 'orpc');
    const create = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Call the bank' } });
    const { id, steps } = create.body.json;
    const stepRequests = [
      { id: steps[0].id, title: 'Call the bank', estimateSeconds: 300, groupId: null },
    ];
    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Call the bank',
        status: 'canceled',
        steps: stepRequests,
        due: null,
        repeat: null,
        editEventId: null,
      },
    });

    const readyAndDue = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Call the bank',
        status: 'ready',
        steps: stepRequests,
        due: { date: '2026-12-18', time: null, isOptional: false },
        repeat: null,
        editEventId: null,
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect(readyAndDue.status).toBe(423);
    expect(get.body.json).toMatchObject({ status: 'canceled', due: null });
  });

  it('refuses marking a step of a Canceled task done, and still archives the task', async () => {
    const client = openTaskApi('5d9a3c4e-1f6b-4a8c-8d2e-3f4a5b6c7d8e').set('X-CSRF-Token', 'orpc');
    const create = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Call the bank' } });
    const { id, steps } = create.body.json;
    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Call the bank',
        status: 'canceled',
        groups: [],
        steps: [{ id: steps[0].id, title: 'Call the bank', estimateSeconds: 300, groupId: null }],
        due: null,
        repeat: null,
        editEventId: null,
      },
    });

    const marked = await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId: steps[0].id, timeSpentSeconds: 120 } });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });
    const archived = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Call the bank',
        status: 'archived',
        groups: [],
        steps: [{ id: steps[0].id, title: 'Call the bank', estimateSeconds: 300, groupId: null }],
        due: null,
        repeat: null,
        editEventId: null,
      },
    });

    expect(marked.status).toBe(423);
    expect(get.body.json.steps[0]).toMatchObject({ status: 'ready', timeSpentSeconds: null });
    expect(archived.status).toBe(200);
    expect(archived.body.json.task).toMatchObject({ status: 'archived' });
  });

  it('refuses a title change to a Done task', async () => {
    const client = openTaskApi('6e0b4d5f-2a7c-4b9d-9e3f-4a5b6c7d8e9f').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Pay rent' } });
    const { id, steps } = create.body.json;
    await client.post('/rpc/tasks/complete').send({ json: { id } });

    const renamed = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Pay March rent',
        groups: [],
        steps: [{ id: steps[0].id, title: 'Pay rent', estimateSeconds: 300, groupId: null }],
        due: null,
        repeat: null,
        editEventId: null,
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect(renamed.status).toBe(423);
    expect(get.body.json).toMatchObject({ title: 'Pay rent', status: 'done' });
  });

  it('refuses a progress restore that keeps a Done task Done, and allows the undo to Ready', async () => {
    const client = openTaskApi('7f1c5e6a-3b8d-4cae-8f40-5b6c7d8e9fa0').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Pay rent' } });
    const { id, steps } = create.body.json;
    await client.post('/rpc/tasks/complete').send({ json: { id } });

    const keptDone = await client.post('/rpc/tasks/restoreProgress').send({
      json: {
        id,
        status: 'done',
        steps: [{ id: steps[0].id, status: 'done', timeSpentSeconds: 300 }],
        due: { date: '2026-12-18', time: null, isOptional: false },
        repeat: null,
        lastCompletedAt: null,
        completionCount: 0,
      },
    });
    const undone = await client.post('/rpc/tasks/restoreProgress').send({
      json: {
        id,
        status: 'ready',
        steps: [{ id: steps[0].id, status: 'ready', timeSpentSeconds: null }],
        due: null,
        repeat: null,
        lastCompletedAt: null,
        completionCount: 0,
      },
    });

    expect(keptDone.status).toBe(423);
    expect(undone.status).toBe(200);
    expect(undone.body.json).toMatchObject({ status: 'ready', due: null });
  });
});
