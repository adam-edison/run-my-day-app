import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { readSessionCookie, sendSignUp } from '../_fixtures/authentication/authentication-app';
import { createAppDatabaseClient } from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';
import { RoutineRepository } from '../../src/routine/routine.repository';
import { routineEntry } from '../../src/routine/routine-entry.schema';

describe('looped routine entries with PostgreSQL', () => {
  it('saves Push-ups with 3 loops and reads the loop count back', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.99' } });
    const client = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(signUp) });
    const pushUps = await client.post('/api/tasks').send({ title: 'Push-ups' });
    const create = await client.post('/api/routines').send({ name: 'Circuit routine' });
    const path = '/api/routines/' + create.body.id;

    const save = await client
      .patch(path)
      .send({ name: 'Circuit routine', entries: [{ loopCount: 3, taskId: pushUps.body.id }] });
    const get = await client.get(path);

    expect([save.status, get.status]).toEqual([200, 200]);
    expect(get.body.entries).toEqual([
      { id: save.body.entries[0].id, loopCount: 3, task: pushUps.body },
    ]);
  });

  it('refuses a routine entry row with 0 loops', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();

    await expect(
      database.runAsUser({
        userId,
        run: async transaction => {
          const repository = new RoutineRepository({ databaseTransaction: transaction });
          const workout = await repository.createRoutine({ userId, name: 'Workout routine' });
          const circuit = await repository.createRoutine({ userId, name: 'Circuit routine' });
          return transaction.insert(routineEntry).values({
            userId,
            routineId: workout.id,
            position: 0,
            loopCount: 0,
            innerRoutineId: circuit.id,
          });
        },
      })
    ).rejects.toMatchObject({ cause: { code: '23514' } });
  });
});
