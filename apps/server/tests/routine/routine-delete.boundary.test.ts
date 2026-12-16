import { describe, expect, it } from 'vitest';

import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

describe('deleting routines with PostgreSQL', () => {
  it('deletes a routine and removes it from every routine that holds it', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.150');
    const shower = await client.post('/api/tasks').send({ title: 'Shower' });
    const wipe = await client.post('/api/tasks').send({ title: 'Wipe counter' });
    const vitamins = await client.post('/api/tasks').send({ title: 'Vitamins' });
    const cleaning = await client.post('/api/routines').send({ name: 'Cleaning routine' });
    const morning = await client.post('/api/routines').send({ name: 'Morning routine' });
    const evening = await client.post('/api/routines').send({ name: 'Evening routine' });
    const cleaningPath = '/api/routines/' + cleaning.body.id;
    const morningPath = '/api/routines/' + morning.body.id;
    const eveningPath = '/api/routines/' + evening.body.id;
    await client.patch(cleaningPath).send({
      name: 'Cleaning routine',
      entries: [{ taskId: wipe.body.id }],
    });
    await client.patch(morningPath).send({
      name: 'Morning routine',
      entries: [
        { taskId: shower.body.id },
        { routineId: cleaning.body.id },
        { taskId: vitamins.body.id },
      ],
    });
    await client.patch(eveningPath).send({
      name: 'Evening routine',
      entries: [{ routineId: cleaning.body.id }],
    });

    const deleted = await client.delete(cleaningPath);
    const cleaningGet = await client.get(cleaningPath);
    const morningGet = await client.get(morningPath);
    const eveningGet = await client.get(eveningPath);
    const wipeGet = await client.get('/api/tasks/' + wipe.body.id);
    const resaved = await client.patch(morningPath).send({
      name: 'Morning routine',
      entries: [{ taskId: vitamins.body.id }, { taskId: shower.body.id }],
    });

    expect([deleted.status, cleaningGet.status, wipeGet.status]).toEqual([200, 404, 200]);
    expect(deleted.body).toEqual({});
    expect(morningGet.body.entries).toEqual([
      { id: expect.any(String), task: shower.body },
      { id: expect.any(String), task: vitamins.body },
    ]);
    expect(eveningGet.body.entries).toEqual([]);
    expect(resaved.status).toBe(200);
  });

  it('refuses to delete another user’s routine and leaves it unchanged', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const owner = await signUpAgent(app, '203.0.113.151');
    const other = await signUpAgent(app, '203.0.113.152');
    const create = await owner.post('/api/routines').send({ name: 'Morning routine' });
    const path = '/api/routines/' + create.body.id;

    const deleted = await other.delete(path);
    const ownerGet = await owner.get(path);

    expect([deleted.status, ownerGet.status]).toEqual([404, 200]);
    expect(ownerGet.body).toEqual(create.body);
  });
});
