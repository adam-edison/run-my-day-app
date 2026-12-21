import { describe, expect, it } from 'vitest';

import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

describe('repeated outbox entries with PostgreSQL', () => {
  it('completes a task once when the same change is sent twice', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.220');
    const created = await client.post('/api/tasks').send({ title: 'Pay rent' });
    const path = `/api/tasks/${created.body.id}/complete`;
    const changeId = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';

    const first = await client.post(path).send({ changeId });
    const logAfterFirst = await client.get('/api/activity-log');
    const repeat = await client.post(path).send({ changeId });
    const logAfterRepeat = await client.get('/api/activity-log');

    expect([first.status, repeat.status]).toEqual([200, 200]);
    expect(repeat.body).toEqual(first.body);
    expect(repeat.body.status).toBe('done');
    expect(logAfterRepeat.body).toEqual(logAfterFirst.body);
  });

  it('refuses a repeated change again when the server refused it the first time', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.221');
    const created = await client.post('/api/tasks').send({ title: 'Pay rent' });
    const { id, steps } = created.body;
    await client.post(`/api/tasks/${id}/complete`).send({});
    const changeId = '1b2c3d4e-5f6a-4b7c-8d9e-0f1a2b3c4d5e';
    const update = {
      title: 'Pay the rent',
      steps: [{ id: steps[0].id, title: 'Pay rent', estimateSeconds: 300 }],
      due: null,
      repeat: null,
      changeId,
    };

    const first = await client.patch(`/api/tasks/${id}`).send(update);
    const repeat = await client.patch(`/api/tasks/${id}`).send(update);

    expect([first.status, repeat.status]).toEqual([423, 423]);
  });

  it('applies the same change ID once for each user', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const alice = await signUpAgent(app, '203.0.113.222');
    const bob = await signUpAgent(app, '203.0.113.223');
    const aliceTask = await alice.post('/api/tasks').send({ title: 'Buy groceries' });
    const bobTask = await bob.post('/api/tasks').send({ title: 'Prep slides' });
    const changeId = '2c3d4e5f-6a7b-4c8d-9e0f-1a2b3c4d5e6f';

    const aliceComplete = await alice
      .post(`/api/tasks/${aliceTask.body.id}/complete`)
      .send({ changeId });
    const bobComplete = await bob.post(`/api/tasks/${bobTask.body.id}/complete`).send({ changeId });

    expect([aliceComplete.status, bobComplete.status]).toEqual([200, 200]);
    expect([aliceComplete.body.title, bobComplete.body.title]).toEqual([
      'Buy groceries',
      'Prep slides',
    ]);
  });

  it('archives a routine once when the same change is sent twice', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.224');
    const created = await client.post('/api/routines').send({ name: 'Morning routine' });
    const path = `/api/routines/${created.body.id}/archive`;
    const changeId = '3d4e5f6a-7b8c-4d9e-8f0a-2b3c4d5e6f7a';

    const first = await client.post(path).send({ changeId });
    const logAfterFirst = await client.get('/api/activity-log');
    const repeat = await client.post(path).send({ changeId });
    const logAfterRepeat = await client.get('/api/activity-log');

    expect([first.status, repeat.status]).toEqual([200, 200]);
    expect(repeat.body).toEqual(first.body);
    expect(repeat.body.isArchived).toBe(true);
    expect(logAfterRepeat.body).toEqual(logAfterFirst.body);
  });
});
