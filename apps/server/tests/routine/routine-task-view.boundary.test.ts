import { describe, expect, it } from 'vitest';

import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

describe('task views inside routines with PostgreSQL', () => {
  it('reads a routine back with its task view and task, in their order', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.141');
    const view = await client.post('/api/task-views').send({ name: 'Quick chores' });
    const shower = await client.post('/api/tasks').send({ title: 'Shower' });
    const morning = await client.post('/api/routines').send({ name: 'Morning routine' });
    const path = '/api/routines/' + morning.body.id;

    const saved = await client.patch(path).send({
      name: 'Morning routine',
      entries: [{ taskViewId: view.body.id }, { taskId: shower.body.id }],
    });
    const get = await client.get(path);

    expect(saved.status).toBe(200);
    expect(get.body.entries).toEqual([
      { id: expect.any(String), view: view.body },
      { id: expect.any(String), task: shower.body },
    ]);
  });

  it('removes a deleted task view from both routines that had it, and keeps their tasks', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.142');
    const view = await client.post('/api/task-views').send({ name: 'Quick chores' });
    const shower = await client.post('/api/tasks').send({ title: 'Shower' });
    const morning = await client.post('/api/routines').send({ name: 'Morning routine' });
    const evening = await client.post('/api/routines').send({ name: 'Evening routine' });
    const morningPath = '/api/routines/' + morning.body.id;
    const eveningPath = '/api/routines/' + evening.body.id;
    await client.patch(morningPath).send({
      name: 'Morning routine',
      entries: [{ taskViewId: view.body.id }, { taskId: shower.body.id }],
    });
    await client
      .patch(eveningPath)
      .send({ name: 'Evening routine', entries: [{ taskViewId: view.body.id }] });

    const remove = await client.delete('/api/task-views/' + view.body.id);
    const morningGet = await client.get(morningPath);
    const eveningGet = await client.get(eveningPath);

    expect(remove.status).toBe(200);
    expect(morningGet.body.entries).toEqual([{ id: expect.any(String), task: shower.body }]);
    expect(eveningGet.body.entries).toEqual([]);
  });

  it('refuses an entry that names another user’s task view', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const owner = await signUpAgent(app, '203.0.113.143');
    const other = await signUpAgent(app, '203.0.113.144');
    const otherView = await other.post('/api/task-views').send({ name: 'Their chores' });
    const morning = await owner.post('/api/routines').send({ name: 'Morning routine' });
    const path = '/api/routines/' + morning.body.id;

    const update = await owner
      .patch(path)
      .send({ name: 'Morning routine', entries: [{ taskViewId: otherView.body.id }] });
    const get = await owner.get(path);

    expect(update.status).toBe(409);
    expect(get.body.entries).toEqual([]);
  });
});
