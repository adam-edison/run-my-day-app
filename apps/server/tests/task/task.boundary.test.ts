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
import { TestStepRepository } from '../_repositories/test-step.repository';
import { TaskRepository } from '../../src/task/task.repository';

describe('tasks with PostgreSQL', () => {
  it('reads back saved tasks oldest first', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.60' } });
    const client = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(signUp) });
    const first = await client.post('/api/tasks').send({ title: 'Water plants' });
    const second = await client.post('/api/tasks').send({ title: 'Call the dentist' });
    const list = await client.get('/api/tasks');

    expect([first.status, second.status, list.status]).toEqual([200, 200, 200]);
    expect(list.body).toEqual([
      { ...first.body, title: 'Water plants' },
      { ...second.body, title: 'Call the dentist' },
    ]);
  });

  it('shows each user only their own tasks', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const firstUser = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.61' } });
    const secondUser = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.62' } });
    const alice = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(firstUser) });
    const bob = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(secondUser) });
    const first = await alice.post('/api/tasks').send({ title: 'Buy groceries' });
    const second = await bob.post('/api/tasks').send({ title: 'Prep slides' });
    const aliceList = await alice.get('/api/tasks');
    const bobList = await bob.get('/api/tasks');

    expect([first.status, second.status, aliceList.status, bobList.status]).toEqual([
      200, 200, 200, 200,
    ]);
    expect(aliceList.body).toEqual([{ ...first.body, title: 'Buy groceries' }]);
    expect(bobList.body).toEqual([{ ...second.body, title: 'Prep slides' }]);
  });

  it('rejects a task insert for another user', async () => {
    const userId = await createTestUser();
    const otherUserId = await createTestUser();
    const database = createAppDatabaseClient();

    await expect(
      database.runAsUser({
        userId,
        run: transaction =>
          new TaskRepository({ databaseTransaction: transaction }).createTask({
            userId: otherUserId,
            title: 'Pay rent',
            steps: [{ title: 'Pay rent', estimateSeconds: 300 }],
          }),
      })
    ).rejects.toMatchObject({ cause: { code: '42501' } });
  });

  it('refuses to read, rename, or delete another user’s task and leaves it unchanged', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const ownerSession = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.63' } });
    const otherSession = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.64' } });
    const owner = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(ownerSession) });
    const other = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(otherSession) });
    const create = await owner.post('/api/tasks').send({ title: 'Pay rent' });
    const path = '/api/tasks/' + create.body.id;

    const get = await other.get(path);
    const update = await other
      .patch(path)
      .send({ title: 'Pay someone else’s rent', steps: create.body.steps, due: null });
    const deleted = await other.delete(path);
    const list = await owner.get('/api/tasks');

    expect([create.status, get.status, update.status, deleted.status, list.status]).toEqual([
      200, 404, 404, 404, 200,
    ]);
    expect([get.body.code, update.body.code, deleted.body.code]).toEqual([
      'NOT_FOUND',
      'NOT_FOUND',
      'NOT_FOUND',
    ]);
    expect(list.body).toEqual([{ ...create.body, title: 'Pay rent' }]);
  });

  it('lets the owner rename and delete a task', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.65' } });
    const client = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(signUp) });
    const create = await client.post('/api/tasks').send({ title: 'Pay rent' });
    const path = '/api/tasks/' + create.body.id;

    const update = await client
      .patch(path)
      .send({ title: '  Pay December rent  ', steps: create.body.steps, due: null });
    const get = await client.get(path);
    const deleted = await client.delete(path);
    const list = await client.get('/api/tasks');

    expect([create.status, update.status, get.status, deleted.status, list.status]).toEqual([
      200, 200, 200, 200, 200,
    ]);
    expect(get.body).toEqual({ ...create.body, title: 'Pay December rent' });
    expect(list.body).toEqual([]);
  });

  it('rejects a step insert for another user', async () => {
    const userId = await createTestUser();
    const otherUserId = await createTestUser();
    const database = createAppDatabaseClient();
    const task = await database.runAsUser({
      userId,
      run: transaction =>
        new TaskRepository({ databaseTransaction: transaction }).createTask({
          userId,
          title: 'Pay rent',
          steps: [{ title: 'Pay rent', estimateSeconds: 300 }],
        }),
    });
    const steps = new TestStepRepository({ databaseClient: database });

    await expect(
      steps.createStepAsUser({ queryUserId: userId, rowOwnerId: otherUserId, taskId: task.id })
    ).rejects.toMatchObject({ cause: { code: '42501' } });
  });

  it('rejects an empty stored title', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();

    await expect(
      database.runAsUser({
        userId,
        run: transaction =>
          new TaskRepository({ databaseTransaction: transaction }).createTask({
            userId,
            title: '',
            steps: [{ title: 'Pay rent', estimateSeconds: 300 }],
          }),
      })
    ).rejects.toMatchObject({ cause: { code: '23514', constraint: 'task_title_is_nonblank' } });
  });

  it('grants select, insert, update, and delete on tasks to the app role', async () => {
    const { DATABASE_APP_USER: appRole } = inject('databaseSettings');
    const roles = new DatabaseRoleRepository({ databaseClient: createOwnerDatabaseClient() });

    expect(await roles.findTableGrants(appRole, 'task')).toEqual([
      { privilege: 'DELETE' },
      { privilege: 'INSERT' },
      { privilege: 'SELECT' },
      { privilege: 'UPDATE' },
    ]);
  });

  it('grants select, insert, update, and delete on steps to the app role', async () => {
    const { DATABASE_APP_USER: appRole } = inject('databaseSettings');
    const roles = new DatabaseRoleRepository({ databaseClient: createOwnerDatabaseClient() });

    expect(await roles.findTableGrants(appRole, 'step')).toEqual([
      { privilege: 'DELETE' },
      { privilege: 'INSERT' },
      { privilege: 'SELECT' },
      { privilege: 'UPDATE' },
    ]);
  });

  it('saves a new task with one step and reads back reordered steps', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.66' } });
    const client = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(signUp) });
    const create = await client.post('/api/tasks').send({ title: 'Clean kitchen' });
    const path = '/api/tasks/' + create.body.id;
    const [firstStep] = create.body.steps;
    const update = await client.patch(path).send({
      title: 'Clean kitchen',
      steps: [
        { title: 'Counters', estimateSeconds: 300 },
        { title: 'Floor', estimateSeconds: 300 },
        firstStep,
      ],
      due: null,
    });
    const list = await client.get('/api/tasks');

    expect([create.status, update.status, list.status]).toEqual([200, 200, 200]);
    expect(create.body.steps).toEqual([
      { id: expect.any(String), title: 'Clean kitchen', estimateSeconds: 300 },
    ]);
    expect(list.body[0].steps).toEqual([
      { id: expect.any(String), title: 'Counters', estimateSeconds: 300 },
      { id: expect.any(String), title: 'Floor', estimateSeconds: 300 },
      firstStep,
    ]);
  });
});
