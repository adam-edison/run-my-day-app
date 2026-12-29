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
        status: 'started',
        groups: [],
        steps: [
          {
            id: create.body.json.steps[0].id,
            title: 'Paint walls',
            estimateSeconds: 300,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
          },
        ],
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([create.status, update.status, get.status]).toEqual([200, 200, 200]);
    expect([create.body.json.status, update.body.json.task.status, get.body.json.status]).toEqual([
      'ready',
      'started',
      'started',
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
        groups: [],
        steps: [
          {
            id: create.body.json.steps[0].id,
            title: 'Paint walls',
            estimateSeconds: 300,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
          },
        ],
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([update.status, get.status]).toEqual([400, 200]);
    expect(get.body.json.status).toBe('ready');
  });

  it('refuses the old Inbox status for a new task and for a saved task, which stays Ready', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const refused = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Buy milk', status: 'inbox' } });
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Paint walls' } });
    const { id } = create.body.json;
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        due: null,
        repeat: null,
        title: 'Paint walls',
        status: 'inbox',
        groups: [],
        steps: [
          {
            id: create.body.json.steps[0].id,
            title: 'Paint walls',
            estimateSeconds: 300,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
          },
        ],
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([refused.status, create.status, update.status]).toEqual([400, 200, 400]);
    expect(get.body.json.status).toBe('ready');
  });

  it('marks the only step done with its time spent, and completes the task at the time of the mark', async () => {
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
      lastCompletedAt: '2026-12-10T10:00:00.000Z',
      completionCount: 1,
      statusBeforeDone: 'ready',
      groups: [],
      steps: [
        {
          id: steps[0].id,
          title: 'Buy stamps',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          runsInBackground: false,
          groupId: null,
          status: 'done',
          timeSpentSeconds: 2100,
          finishedRounds: 1,
          finishedLoops: 0,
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
});
