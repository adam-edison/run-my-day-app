import request from 'supertest';
import { describe, expect, inject, it } from 'vitest';

import { readSessionCookie, sendSignUp } from '../_fixtures/authentication/authentication-app';
import {
  createAppDatabaseClient,
  createOwnerDatabaseClient,
} from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';
import { DatabaseRoleRepository } from '../_repositories/database-role.repository';
import { RoutineRepository } from '../../src/routine/routine.repository';

describe('routines with PostgreSQL', () => {
  it('saves two task entries, reorders them, and reads the new order back', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.90' } });
    const client = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(signUp) });
    const shower = await client.post('/api/tasks').send({ title: 'Shower' });
    const vitamins = await client.post('/api/tasks').send({ title: 'Vitamins' });
    const create = await client.post('/api/routines').send({ name: 'Morning routine' });
    const path = '/api/routines/' + create.body.id;

    const firstSave = await client.patch(path).send({
      name: 'Morning routine',
      entries: [
        { loopCount: 1, taskId: shower.body.id },
        { loopCount: 1, taskId: vitamins.body.id },
      ],
    });
    const [showerEntry, vitaminsEntry] = firstSave.body.entries;
    const reorder = await client.patch(path).send({
      name: 'Morning routine',
      entries: [
        { id: vitaminsEntry.id, loopCount: 1, taskId: vitamins.body.id },
        { id: showerEntry.id, loopCount: 1, taskId: shower.body.id },
      ],
    });
    const get = await client.get(path);

    expect([create.status, firstSave.status, reorder.status, get.status]).toEqual([
      200, 200, 200, 200,
    ]);
    expect(get.body).toEqual({
      ...create.body,
      entries: [
        { id: vitaminsEntry.id, loopCount: 1, task: vitamins.body },
        { id: showerEntry.id, loopCount: 1, task: shower.body },
      ],
    });
  });

  it('refuses to read or change another user’s routine and leaves it unchanged', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const ownerSession = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.91' } });
    const otherSession = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.92' } });
    const owner = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(ownerSession) });
    const other = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(otherSession) });
    const shower = await owner.post('/api/tasks').send({ title: 'Shower' });
    const create = await owner.post('/api/routines').send({ name: 'Morning routine' });
    const path = '/api/routines/' + create.body.id;
    const saved = await owner
      .patch(path)
      .send({ name: 'Morning routine', entries: [{ loopCount: 1, taskId: shower.body.id }] });

    const get = await other.get(path);
    const update = await other.patch(path).send({ name: 'Taken over', entries: [] });
    const otherList = await other.get('/api/routines');
    const ownerGet = await owner.get(path);

    expect([get.status, update.status, otherList.status]).toEqual([404, 404, 200]);
    expect(otherList.body).toEqual([]);
    expect(ownerGet.body).toEqual(saved.body);
  });

  it('refuses an entry for another user’s task', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const ownerSession = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.93' } });
    const otherSession = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.94' } });
    const owner = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(ownerSession) });
    const other = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(otherSession) });
    const ownerTask = await owner.post('/api/tasks').send({ title: 'Pay rent' });
    const create = await other.post('/api/routines').send({ name: 'Morning routine' });
    const path = '/api/routines/' + create.body.id;

    const update = await other
      .patch(path)
      .send({ name: 'Morning routine', entries: [{ loopCount: 1, taskId: ownerTask.body.id }] });
    const get = await other.get(path);

    expect(update.status).toBe(409);
    expect(get.body.entries).toEqual([]);
  });

  it('removes a task’s entries from its routines when the task is deleted', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.95' } });
    const client = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(signUp) });
    const shower = await client.post('/api/tasks').send({ title: 'Shower' });
    const vitamins = await client.post('/api/tasks').send({ title: 'Vitamins' });
    const create = await client.post('/api/routines').send({ name: 'Morning routine' });
    const path = '/api/routines/' + create.body.id;
    await client.patch(path).send({
      name: 'Morning routine',
      entries: [
        { loopCount: 1, taskId: shower.body.id },
        { loopCount: 1, taskId: vitamins.body.id },
      ],
    });

    const deleted = await client.delete('/api/tasks/' + shower.body.id);
    const get = await client.get(path);

    expect([deleted.status, get.status]).toEqual([200, 200]);
    expect(get.body.entries).toEqual([
      { id: expect.any(String), loopCount: 1, task: vitamins.body },
    ]);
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

  it('grants select, insert, update, and delete on routines and their entries to the app role', async () => {
    const { DATABASE_APP_USER: appRole } = inject('databaseSettings');
    const roles = new DatabaseRoleRepository({ databaseClient: createOwnerDatabaseClient() });
    const grants = [
      { privilege: 'DELETE' },
      { privilege: 'INSERT' },
      { privilege: 'SELECT' },
      { privilege: 'UPDATE' },
    ];

    expect(await roles.findTableGrants(appRole, 'routine')).toEqual(grants);
    expect(await roles.findTableGrants(appRole, 'routine_entry')).toEqual(grants);
  });
});
