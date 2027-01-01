import { describe, expect, it } from 'vitest';

import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import { createAppDatabaseClient } from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';
import { RoutineEntryMissingError } from '../../src/routine/routine.error';
import { RoutineRepository } from '../../src/routine/routine.repository';

describe('routines with PostgreSQL', () => {
  it('saves two task entries, reorders them, and reads the new order back', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.120');
    const shower = await client.post('/api/tasks').send({ title: 'Shower' });
    const vitamins = await client.post('/api/tasks').send({ title: 'Vitamins' });
    const create = await client.post('/api/routines').send({ name: 'Morning routine' });
    const path = '/api/routines/' + create.body.id;

    await client.patch(path).send({
      name: 'Morning routine',
      entries: [{ taskId: shower.body.id }, { taskId: vitamins.body.id }],
    });
    const reordered = await client.patch(path).send({
      name: 'Morning routine',
      entries: [{ taskId: vitamins.body.id }, { taskId: shower.body.id }],
    });
    const list = await client.get('/api/routines');

    expect(reordered.status).toBe(200);
    expect(list.body).toEqual([
      {
        id: create.body.id,
        createdAt: create.body.createdAt,
        name: 'Morning routine',
        announcesStart: true,
        announcesEnd: true,
        announcementMusic: 'lower',
        loweredMusicPercent: 40,
        rewindsMusic: false,
        isArchived: false,
        lastRunAt: null,
        entries: [
          { id: expect.any(String), task: vitamins.body },
          { id: expect.any(String), task: shower.body },
        ],
      },
    ]);
  });

  it('refuses to read or change another user’s routine and leaves it unchanged', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const owner = await signUpAgent(app, '203.0.113.121');
    const other = await signUpAgent(app, '203.0.113.122');
    const otherTask = await other.post('/api/tasks').send({ title: 'Prep slides' });
    const create = await owner.post('/api/routines').send({ name: 'Morning routine' });
    const path = '/api/routines/' + create.body.id;

    const get = await other.get(path);
    const update = await other
      .patch(path)
      .send({ name: 'Taken over', entries: [{ taskId: otherTask.body.id }] });
    const otherList = await other.get('/api/routines');
    const ownerGet = await owner.get(path);

    expect([get.status, update.status, otherList.status]).toEqual([404, 404, 200]);
    expect(otherList.body).toEqual([]);
    expect(ownerGet.body).toEqual(create.body);
  });

  it('refuses an entry that names another user’s task', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const owner = await signUpAgent(app, '203.0.113.123');
    const other = await signUpAgent(app, '203.0.113.124');
    const otherTask = await other.post('/api/tasks').send({ title: 'Prep slides' });
    const create = await owner.post('/api/routines').send({ name: 'Morning routine' });
    const path = '/api/routines/' + create.body.id;

    const update = await owner
      .patch(path)
      .send({ name: 'Morning routine', entries: [{ taskId: otherTask.body.id }] });
    const get = await owner.get(path);

    expect(update.status).toBe(409);
    expect(get.body.entries).toEqual([]);
  });

  it('keeps an archived task in every routine and saves the routine afterwards', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.125');
    const shower = await client.post('/api/tasks').send({ title: 'Shower' });
    const vitamins = await client.post('/api/tasks').send({ title: 'Vitamins' });
    const morning = await client.post('/api/routines').send({ name: 'Morning routine' });
    const evening = await client.post('/api/routines').send({ name: 'Evening routine' });
    const morningPath = '/api/routines/' + morning.body.id;
    const eveningPath = '/api/routines/' + evening.body.id;
    await client.patch(morningPath).send({
      name: 'Morning routine',
      entries: [{ taskId: shower.body.id }, { taskId: vitamins.body.id }],
    });
    await client.patch(eveningPath).send({
      name: 'Evening routine',
      entries: [{ taskId: shower.body.id }],
    });

    const archived = await client.patch('/api/tasks/' + shower.body.id).send({
      title: 'Shower',
      status: 'archived',
      groups: [],
      steps: [
        { id: shower.body.steps[0].id, title: 'Shower', estimateSeconds: 300, groupId: null },
      ],
      due: null,
      repeat: null,
    });
    const morningGet = await client.get(morningPath);
    const eveningGet = await client.get(eveningPath);
    const resaved = await client.patch(morningPath).send({
      name: 'Morning routine',
      entries: [{ taskId: vitamins.body.id }, { taskId: shower.body.id }],
    });

    expect(archived.status).toBe(200);
    expect(morningGet.body.entries).toEqual([
      { id: expect.any(String), task: archived.body.task },
      { id: expect.any(String), task: vitamins.body },
    ]);
    expect(eveningGet.body.entries).toEqual([{ id: expect.any(String), task: archived.body.task }]);
    expect(resaved.status).toBe(200);
    expect(resaved.body.entries).toHaveLength(2);
  });

  it('rejects a routine insert for another user', async () => {
    const userId = await createTestUser();
    const otherUserId = await createTestUser();
    const database = createAppDatabaseClient();

    await expect(
      database.runAsUser({
        userId,
        run: transaction =>
          new RoutineRepository({ databaseTransaction: transaction }).createRoutine({
            userId: otherUserId,
            name: 'Morning routine',
          }),
      })
    ).rejects.toMatchObject({ cause: { code: '42501' } });
  });

  it('turns an entry for a task deleted during the save into a missing entry refusal', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();

    await expect(
      database.runAsUser({
        userId,
        run: async transaction => {
          const routines = new RoutineRepository({ databaseTransaction: transaction });
          const { id } = await routines.createRoutine({ userId, name: 'Morning routine' });
          return routines.updateRoutine(
            {
              id,
              name: 'Morning routine',
              entries: [{ taskId: '0b0f3c1e-5d7a-4c8e-9f2b-6a1d4e7c9b30' }],
            },
            userId
          );
        },
      })
    ).rejects.toBeInstanceOf(RoutineEntryMissingError);
  });
});
