import { sql } from 'drizzle-orm';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { readSessionCookie, sendSignUp } from '../_fixtures/authentication/authentication-app';
import { createAppDatabaseClient } from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { openRoutineService } from '../_fixtures/routine/routine-service';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';
import { RoutineRepository } from '../../src/routine/routine.repository';
import { routineEntry } from '../../src/routine/routine-entry.schema';

describe('routines inside routines with PostgreSQL', () => {
  it('saves Cleaning routine inside Morning routine and reads it back nested', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.96' } });
    const client = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(signUp) });
    const wipe = await client.post('/api/tasks').send({ title: 'Wipe counter' });
    const cleaning = await client.post('/api/routines').send({ name: 'Cleaning routine' });
    const morning = await client.post('/api/routines').send({ name: 'Morning routine' });
    const cleaningSave = await client
      .patch('/api/routines/' + cleaning.body.id)
      .send({ name: 'Cleaning routine', entries: [{ loopCount: 1, taskId: wipe.body.id }] });

    const morningSave = await client
      .patch('/api/routines/' + morning.body.id)
      .send({ name: 'Morning routine', entries: [{ loopCount: 1, routineId: cleaning.body.id }] });
    const get = await client.get('/api/routines/' + morning.body.id);

    expect([morningSave.status, get.status]).toEqual([200, 200]);
    expect(get.body).toEqual({
      ...morning.body,
      entries: [{ id: morningSave.body.entries[0].id, loopCount: 1, routine: cleaningSave.body }],
    });
  });

  it('refuses an entry for another user’s routine', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const ownerSession = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.97' } });
    const otherSession = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.98' } });
    const owner = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(ownerSession) });
    const other = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(otherSession) });
    const ownerRoutine = await owner.post('/api/routines').send({ name: 'Cleaning routine' });
    const create = await other.post('/api/routines').send({ name: 'Morning routine' });
    const path = '/api/routines/' + create.body.id;

    const update = await other.patch(path).send({
      name: 'Morning routine',
      entries: [{ loopCount: 1, routineId: ownerRoutine.body.id }],
    });
    const get = await other.get(path);

    expect(update.status).toBe(409);
    expect(get.body.entries).toEqual([]);
  });

  it('refuses a routine entry row with both a task and a routine', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();

    await expect(
      database.runAsUser({
        userId,
        run: async transaction => {
          const repository = new RoutineRepository({ databaseTransaction: transaction });
          const morning = await repository.createRoutine({ userId, name: 'Morning routine' });
          const cleaning = await repository.createRoutine({ userId, name: 'Cleaning routine' });
          return transaction.insert(routineEntry).values({
            userId,
            routineId: morning.id,
            position: 0,
            loopCount: 1,
            taskId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
            innerRoutineId: cleaning.id,
          });
        },
      })
    ).rejects.toMatchObject({ cause: { code: '23514' } });
  });

  it('makes a save wait for one in progress, refuses the loop, and keeps routines readable', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();
    const [morning, cleaning] = await database.runAsUser({
      userId,
      run: async transaction => {
        const routines = new RoutineRepository({ databaseTransaction: transaction });
        const first = await routines.createRoutine({ userId, name: 'Morning routine' });
        const second = await routines.createRoutine({ userId, name: 'Cleaning routine' });
        return [first, second];
      },
    });

    const firstSave = database.runAsUser({
      userId,
      run: async transaction => {
        const saved = await openRoutineService(transaction, userId).updateRoutine({
          id: morning.id,
          name: 'Morning routine',
          entries: [{ loopCount: 1, routineId: cleaning.id }],
        });
        await transaction.execute(sql`select pg_sleep(0.5)`);
        return saved;
      },
    });
    await new Promise(resolve => setTimeout(resolve, 200));
    const secondSave = database.runAsUser({
      userId,
      run: transaction =>
        openRoutineService(transaction, userId).updateRoutine({
          id: cleaning.id,
          name: 'Cleaning routine',
          entries: [{ loopCount: 1, routineId: morning.id }],
        }),
    });
    const results = await Promise.allSettled([firstSave, secondSave]);
    const routines = await database.runAsUser({
      userId,
      run: transaction => openRoutineService(transaction, userId).findRoutines(),
    });

    expect(results.map(result => result.status)).toEqual(['fulfilled', 'rejected']);
    expect(results[1]).toMatchObject({
      reason: {
        message:
          'Cleaning routine would contain itself: ' +
          'Cleaning routine → Morning routine → Cleaning routine.',
      },
    });
    const entryCounts = routines.map(routine => [routine.name, routine.entries.length]);
    expect(Object.fromEntries(entryCounts)).toEqual({
      'Morning routine': 1,
      'Cleaning routine': 0,
    });
  });
});
