import type { ActivityEvent } from '@run-my-day/core/activity-log';
import { describe, expect, it } from 'vitest';

import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import { createOwnerDatabaseClient } from '../_fixtures/database/test-database';
import { toStepRequests } from '../_fixtures/task/step-requests';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';
import { TaskLockRepository } from '../_repositories/task-lock.repository';

describe('two writes to one task at once with PostgreSQL', () => {
  it('records each rename with the title the task had just before that rename', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.140');
    const locks = new TaskLockRepository({ databaseClient: createOwnerDatabaseClient() });
    const create = await client.post('/api/tasks').send({ title: 'Pay rent' });
    const { id, steps } = create.body;
    const stepRequests = [{ id: steps[0].id, title: 'Pay rent', estimateSeconds: 300 }];
    const save = { steps: stepRequests, due: null, repeat: null, editEventId: null };

    const lock = await locks.holdTaskLock(id);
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
    const locks = new TaskLockRepository({ databaseClient: createOwnerDatabaseClient() });
    const create = await client.post('/api/tasks').send({ title: 'Clean kitchen' });
    const { id } = create.body;
    const dishesId = create.body.steps[0].id;
    const save = { title: 'Clean kitchen', due: null, repeat: null, editEventId: null };
    const twoSteps = await client.patch('/api/tasks/' + id).send({
      ...save,
      steps: [
        { id: dishesId, title: 'Dishes', estimateSeconds: 300 },
        { title: 'Counters', estimateSeconds: 300 },
      ],
    });
    const steps = toStepRequests(twoSteps.body.task.steps);

    const lock = await locks.holdTaskLock(id);
    const backlog = client
      .patch('/api/tasks/' + id)
      .send({ ...save, status: 'backlog', steps })
      .then(response => response);
    await expect.poll(() => lock.countWaiters()).toBe(1);
    const dishesDone = client
      .post('/api/tasks/' + id + '/steps/' + dishesId + '/done')
      .send({ timeSpentSeconds: 120 })
      .then(response => response);
    await expect.poll(() => lock.countWaiters()).toBe(2);
    await lock.release();
    const writes = await Promise.all([backlog, dishesDone]);
    const get = await client.get('/api/tasks/' + id);

    expect(writes.map(response => response.status)).toEqual([200, 200]);
    expect(get.body.status).toBe('backlog');
    expect(get.body.steps).toEqual([
      {
        id: dishesId,
        title: 'Dishes',
        estimateSeconds: 300,
        status: 'done',
        timeSpentSeconds: 120,
      },
      {
        id: expect.any(String),
        title: 'Counters',
        estimateSeconds: 300,
        status: 'ready',
        timeSpentSeconds: null,
      },
    ]);
  });

  it('records a delete with the title that a rename just before it saved', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.142');
    const locks = new TaskLockRepository({ databaseClient: createOwnerDatabaseClient() });
    const create = await client.post('/api/tasks').send({ title: 'Call the bank' });
    const { id, steps } = create.body;
    const stepRequests = [{ id: steps[0].id, title: 'Call the bank', estimateSeconds: 300 }];

    const lock = await locks.holdTaskLock(id);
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
    const deleted = client.delete('/api/tasks/' + id).then(response => response);
    await expect.poll(() => lock.countWaiters()).toBe(2);
    await lock.release();
    const writes = await Promise.all([rename, deleted]);
    const list = await client.get('/api/tasks');
    const log = await client.get('/api/activity-log');

    expect(writes.map(response => response.status)).toEqual([200, 200]);
    expect(list.body).toEqual([]);
    expect(log.body.at(-1)).toMatchObject({
      eventType: 'deleted',
      changes: { title: { old: 'Call the credit union', new: null } },
    });
  });
});
