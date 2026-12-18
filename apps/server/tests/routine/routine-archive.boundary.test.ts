import { describe, expect, it } from 'vitest';

import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

describe('archiving routines with PostgreSQL', () => {
  it('archives a routine, keeps it in the routine that holds it, and restores it', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.150');
    const shower = await client.post('/api/tasks').send({ title: 'Shower' });
    const wipe = await client.post('/api/tasks').send({ title: 'Wipe counter' });
    const cleaning = await client.post('/api/routines').send({ name: 'Cleaning routine' });
    const morning = await client.post('/api/routines').send({ name: 'Morning routine' });
    const cleaningPath = '/api/routines/' + cleaning.body.id;
    const morningPath = '/api/routines/' + morning.body.id;
    await client.patch(cleaningPath).send({
      name: 'Cleaning routine',
      entries: [{ taskId: wipe.body.id }],
    });
    await client.patch(morningPath).send({
      name: 'Morning routine',
      entries: [{ taskId: shower.body.id }, { routineId: cleaning.body.id }],
    });

    const archived = await client.post(cleaningPath + '/archive');
    const morningGet = await client.get(morningPath);
    const wipeGet = await client.get('/api/tasks/' + wipe.body.id);
    const restored = await client.post(cleaningPath + '/restore');
    const cleaningGet = await client.get(cleaningPath);

    expect([archived.status, morningGet.status, wipeGet.status, restored.status]).toEqual([
      200, 200, 200, 200,
    ]);
    expect(archived.body).toMatchObject({ name: 'Cleaning routine', isArchived: true });
    expect(morningGet.body.entries).toEqual([
      { id: expect.any(String), task: shower.body },
      { id: expect.any(String), routine: archived.body },
    ]);
    expect(cleaningGet.body).toMatchObject({ name: 'Cleaning routine', isArchived: false });
  });

  it('refuses to archive another user’s routine and leaves it unchanged', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const owner = await signUpAgent(app, '203.0.113.151');
    const other = await signUpAgent(app, '203.0.113.152');
    const create = await owner.post('/api/routines').send({ name: 'Morning routine' });
    const path = '/api/routines/' + create.body.id;

    const archived = await other.post(path + '/archive');
    const ownerGet = await owner.get(path);

    expect([archived.status, ownerGet.status]).toEqual([404, 200]);
    expect(ownerGet.body).toEqual(create.body);
  });
});
