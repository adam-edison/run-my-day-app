import { describe, expect, it } from 'vitest';

import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

describe('routines inside routines with PostgreSQL', () => {
  it('saves a routine inside a routine and keeps an archived task in the inner routine', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.130');
    const wipe = await client.post('/api/tasks').send({ title: 'Wipe counter' });
    const sweep = await client.post('/api/tasks').send({ title: 'Sweep floor' });
    const cleaning = await client.post('/api/routines').send({ name: 'Cleaning routine' });
    const morning = await client.post('/api/routines').send({ name: 'Morning routine' });
    const cleaningPath = '/api/routines/' + cleaning.body.id;
    const morningPath = '/api/routines/' + morning.body.id;
    await client.patch(cleaningPath).send({
      name: 'Cleaning routine',
      entries: [{ taskId: wipe.body.id }, { taskId: sweep.body.id }],
    });

    const saved = await client
      .patch(morningPath)
      .send({ name: 'Morning routine', entries: [{ routineId: cleaning.body.id }] });
    const archived = await client.patch('/api/tasks/' + sweep.body.id).send({
      title: 'Sweep floor',
      status: 'archived',
      groups: [],
      steps: [
        { id: sweep.body.steps[0].id, title: 'Sweep floor', estimateSeconds: 300, groupId: null },
      ],
      due: null,
      repeat: null,
    });
    const morningGet = await client.get(morningPath);

    expect([saved.status, archived.status]).toEqual([200, 200]);
    expect(morningGet.body.entries).toEqual([
      {
        id: expect.any(String),
        routine: {
          id: cleaning.body.id,
          createdAt: cleaning.body.createdAt,
          name: 'Cleaning routine',
          announcesStart: true,
          announcesEnd: true,
          announcementMusic: 'lower',
          loweredMusicPercent: 40,
          rewindsMusic: false,
          isArchived: false,
          lastRunAt: null,
          entries: [
            { id: expect.any(String), task: wipe.body },
            { id: expect.any(String), task: archived.body.task },
          ],
        },
      },
    ]);
  });

  it('stores only one of two saves at once that would make two routines contain each other', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.131');
    const morning = await client.post('/api/routines').send({ name: 'Morning routine' });
    const evening = await client.post('/api/routines').send({ name: 'Evening routine' });
    const morningPath = '/api/routines/' + morning.body.id;
    const eveningPath = '/api/routines/' + evening.body.id;

    const answers = await Promise.all([
      client
        .patch(morningPath)
        .send({ name: 'Morning routine', entries: [{ routineId: evening.body.id }] }),
      client
        .patch(eveningPath)
        .send({ name: 'Evening routine', entries: [{ routineId: morning.body.id }] }),
    ]);
    const list = await client.get('/api/routines');
    const entryCounts = list.body.map((routine: { entries: unknown[] }) => routine.entries.length);

    expect(answers.map(answer => answer.status).sort()).toEqual([200, 422]);
    expect(entryCounts.sort()).toEqual([0, 1]);
  });

  it('refuses an entry that names another user’s routine', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const owner = await signUpAgent(app, '203.0.113.132');
    const other = await signUpAgent(app, '203.0.113.133');
    const otherRoutine = await other.post('/api/routines').send({ name: 'Their routine' });
    const morning = await owner.post('/api/routines').send({ name: 'Morning routine' });
    const path = '/api/routines/' + morning.body.id;

    const update = await owner
      .patch(path)
      .send({ name: 'Morning routine', entries: [{ routineId: otherRoutine.body.id }] });
    const get = await owner.get(path);

    expect(update.status).toBe(409);
    expect(get.body.entries).toEqual([]);
  });
});
