import type { ActivityEvent } from '@run-my-day/core/activity-log';
import { describe, expect, it } from 'vitest';

import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import { holdTaskInsert } from '../_fixtures/task/hold-task-lock';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

describe('repeated task creates with PostgreSQL', () => {
  it('keeps one task and one added event when a create is retried after its response was lost', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.150');
    const operationId = '6f9619ff-8b86-4011-b42d-00c04fc964ff';
    const createRequest = { title: 'Pay rent', operationId };

    await client.post('/api/tasks').send(createRequest);
    const retry = await client.post('/api/tasks').send(createRequest);
    const list = await client.get('/api/tasks');
    const log = await client.get('/api/activity-log');

    expect([retry.status, list.status, log.status]).toEqual([200, 200, 200]);
    expect(list.body).toEqual([retry.body]);
    expect(retry.body.title).toBe('Pay rent');
    expect(
      log.body.map(({ itemType, eventType }: ActivityEvent) => ({ itemType, eventType }))
    ).toEqual([{ itemType: 'task', eventType: 'added' }]);
  });

  it('adds a second task when the same title comes with a new operation ID', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.151');

    await client
      .post('/api/tasks')
      .send({ title: 'Drink water', operationId: '0b5c7a4e-3f0d-4c55-9f8e-0d7c2f1a9b10' });
    await client
      .post('/api/tasks')
      .send({ title: 'Drink water', operationId: '7d1e2c3b-4a59-4f68-8a7b-6c5d4e3f2a10' });
    const list = await client.get('/api/tasks');

    expect(list.body.map((task: { title: string }) => task.title)).toEqual([
      'Drink water',
      'Drink water',
    ]);
  });

  it('gives each user their own task when two users send the same operation ID', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const alice = await signUpAgent(app, '203.0.113.152');
    const bob = await signUpAgent(app, '203.0.113.153');
    const operationId = '3c2b1a09-8f7e-4d6c-9b5a-4e3d2c1b0a99';

    const aliceCreate = await alice
      .post('/api/tasks')
      .send({ title: 'Buy groceries', operationId });
    const bobCreate = await bob.post('/api/tasks').send({ title: 'Prep slides', operationId });
    const aliceList = await alice.get('/api/tasks');
    const bobList = await bob.get('/api/tasks');

    expect([aliceCreate.status, bobCreate.status]).toEqual([200, 200]);
    expect(aliceList.body).toEqual([{ ...aliceCreate.body, title: 'Buy groceries' }]);
    expect(bobList.body).toEqual([{ ...bobCreate.body, title: 'Prep slides' }]);
  });

  it('returns the first task when a retry arrives while the first create is still saving', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.154');
    const session = await client.get('/api/auth/get-session');
    const operationId = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';
    const firstTaskId = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';

    const firstCreate = await holdTaskInsert({
      id: firstTaskId,
      userId: session.body.user.id,
      title: 'Pay rent',
      operationId,
    });
    const retry = client
      .post('/api/tasks')
      .send({ title: 'Pay rent', operationId })
      .then(response => response);
    await expect.poll(() => firstCreate.countWaiters()).toBe(1);
    await firstCreate.release();
    const response = await retry;
    const list = await client.get('/api/tasks');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ id: firstTaskId, title: 'Pay rent' });
    expect(list.body.map((task: { id: string }) => task.id)).toEqual([firstTaskId]);
  });
});
