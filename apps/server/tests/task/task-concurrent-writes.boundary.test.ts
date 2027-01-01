import type { ActivityEvent } from '@run-my-day/core/activity-log';
import { describe, expect, it } from 'vitest';

import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import { holdTaskLock } from '../_fixtures/task/hold-task-lock';
import { toStepRequests } from '../_fixtures/task/step-requests';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

describe('two writes to one task at once with PostgreSQL', () => {
  it('records each rename with the title the task had just before that rename', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.140');
    const create = await client.post('/api/tasks').send({ title: 'Pay rent' });
    const { id, steps } = create.body;
    const stepRequests = [
      { id: steps[0].id, title: 'Pay rent', estimateSeconds: 300, groupId: null },
    ];
    const save = { steps: stepRequests, due: null, repeat: null, editEventId: null };

    const lock = await holdTaskLock(id);
    const december = client
      .patch('/api/tasks/' + id)
      .send({ ...save, title: 'Pay December rent' })
      .then(response => response);
    await expect.poll(() => lock.countWaiters()).toBe(1);
    const january = client
      .patch('/api/tasks/' + id)
      .send({ ...save, title: 'Pay January rent' })
      .then(response => response);
    await expect.poll(() => lock.countWaiters()).toBe(2);
    await lock.release();
    const saves = await Promise.all([december, january]);
    const log = await client.get('/api/activity-log');

    expect(saves.map(response => response.status)).toEqual([200, 200]);
    expect(log.body.slice(1).map((event: ActivityEvent) => event.changes)).toEqual([
      { title: { old: 'Pay rent', new: 'Pay December rent' } },
      { title: { old: 'Pay December rent', new: 'Pay January rent' } },
    ]);
  });

  it('keeps both a status change and a step marked done that run at once', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.141');
    const create = await client.post('/api/tasks').send({ title: 'Clean kitchen' });
    const { id } = create.body;
    const dishesId = create.body.steps[0].id;
    const save = { title: 'Clean kitchen', due: null, repeat: null, editEventId: null };
    const twoSteps = await client.patch('/api/tasks/' + id).send({
      ...save,
      groups: [],
      steps: [
        { id: dishesId, title: 'Dishes', estimateSeconds: 300, groupId: null },
        { title: 'Counters', estimateSeconds: 300, groupId: null },
      ],
    });
    const steps = toStepRequests(twoSteps.body.task.steps);

    const lock = await holdTaskLock(id);
    const startedSave = client
      .patch('/api/tasks/' + id)
      .send({ ...save, status: 'started', steps })
      .then(response => response);
    await expect.poll(() => lock.countWaiters()).toBe(1);
    const dishesDone = client
      .post('/api/tasks/' + id + '/steps/' + dishesId + '/done')
      .send({ timeSpentSeconds: 120 })
      .then(response => response);
    await expect.poll(() => lock.countWaiters()).toBe(2);
    await lock.release();
    const writes = await Promise.all([startedSave, dishesDone]);
    const get = await client.get('/api/tasks/' + id);

    expect(writes.map(response => response.status)).toEqual([200, 200]);
    expect(get.body.status).toBe('started');
    expect(get.body.steps).toEqual([
      {
        id: dishesId,
        title: 'Dishes',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: true,
        announcesStart: true,
        startSounds: [{ id: dishesId, type: 'announcement' }],
        runsInBackground: false,
        groupId: null,
        status: 'done',
        timeSpentSeconds: 120,
        finishedRounds: 1,
        finishedLoops: 0,
      },
      {
        id: expect.any(String),
        title: 'Counters',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: true,
        announcesStart: true,
        startSounds: [{ id: expect.any(String), type: 'announcement' }],
        runsInBackground: false,
        groupId: null,
        status: 'ready',
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ]);
  });

  it('archives a task with the title that a rename just before it saved', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.142');
    const create = await client.post('/api/tasks').send({ title: 'Call the bank' });
    const { id, steps } = create.body;
    const stepRequests = [
      { id: steps[0].id, title: 'Call the bank', estimateSeconds: 300, groupId: null },
    ];

    const lock = await holdTaskLock(id);
    const rename = client
      .patch('/api/tasks/' + id)
      .send({
        title: 'Call the credit union',
        steps: stepRequests,
        due: null,
        repeat: null,
        editEventId: null,
      })
      .then(response => response);
    await expect.poll(() => lock.countWaiters()).toBe(1);
    const archived = client
      .patch('/api/tasks/' + id)
      .send({
        title: 'Call the credit union',
        status: 'archived',
        steps: stepRequests,
        due: null,
        repeat: null,
        editEventId: null,
      })
      .then(response => response);
    await expect.poll(() => lock.countWaiters()).toBe(2);
    await lock.release();
    const writes = await Promise.all([rename, archived]);
    const list = await client.get('/api/tasks');
    const log = await client.get('/api/activity-log');

    expect(writes.map(response => response.status)).toEqual([200, 200]);
    expect(list.body).toMatchObject([{ title: 'Call the credit union', status: 'archived' }]);
    expect(log.body.at(-1)).toMatchObject({
      eventType: 'statusChanged',
      changes: { status: { old: 'ready', new: 'archived' } },
    });
  });
});
