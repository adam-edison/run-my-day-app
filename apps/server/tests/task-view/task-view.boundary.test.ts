import { describe, expect, it } from 'vitest';

import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import { createAppDatabaseClient } from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';
import { TaskViewRepository } from '../../src/task-view/task-view.repository';

describe('task views with PostgreSQL', () => {
  it('saves a filter and a sort, and lists views in the order they were created', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.130');
    const email = await client.post('/api/task-views').send({ name: 'Email' });
    const errands = await client.post('/api/task-views').send({ name: 'Errands' });
    const filter = {
      type: 'group',
      match: 'any',
      conditions: [
        { type: 'condition', property: 'title', operator: 'contains', value: 'reply' },
        { type: 'condition', property: 'routine', operator: 'is', value: false },
      ],
    };
    const sorts = [{ property: 'createdAt', direction: 'descending' }];

    const update = await client.patch('/api/task-views/' + email.body.id).send({ filter, sorts });
    const list = await client.get('/api/task-views');

    expect(update.status).toBe(200);
    expect(list.body).toEqual([{ ...email.body, filter, sorts }, errands.body]);
  });

  it('saves a limit of 3 tasks in PostgreSQL, keeps it without a new one, and removes it', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.137');
    const email = await client.post('/api/task-views').send({ name: 'Email' });
    const path = '/api/task-views/' + email.body.id;
    const filter = { type: 'group', match: 'all', conditions: [] };

    const limited = await client
      .patch(path)
      .send({ filter, sorts: [], limit: { unit: 'tasks', count: 3 } });
    const unnamed = await client.patch(path).send({ filter, sorts: [] });
    const removed = await client.patch(path).send({ filter, sorts: [], limit: null });

    expect(limited.body.limit).toEqual({ unit: 'tasks', count: 3 });
    expect(unnamed.body.limit).toEqual({ unit: 'tasks', count: 3 });
    expect(removed.body.limit).toBeNull();
  });

  it('refuses to read or change another user’s task view and leaves it unchanged', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const owner = await signUpAgent(app, '203.0.113.131');
    const other = await signUpAgent(app, '203.0.113.132');
    const create = await owner.post('/api/task-views').send({ name: 'Email' });
    const path = '/api/task-views/' + create.body.id;

    const get = await other.get(path);
    const update = await other.patch(path).send({
      filter: { type: 'group', match: 'all', conditions: [] },
      sorts: [{ property: 'createdAt', direction: 'descending' }],
    });
    const otherList = await other.get('/api/task-views');
    const ownerGet = await owner.get(path);

    expect([get.status, update.status, otherList.status]).toEqual([404, 404, 200]);
    expect(otherList.body).toEqual([]);
    expect(ownerGet.body).toEqual(create.body);
  });

  it('renames and deletes a view in PostgreSQL through the REST routes', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.133');
    const email = await client.post('/api/task-views').send({ name: 'Email' });
    const errands = await client.post('/api/task-views').send({ name: 'Errands' });

    const rename = await client
      .patch('/api/task-views/' + email.body.id + '/name')
      .send({ name: 'Replies' });
    const remove = await client.delete('/api/task-views/' + errands.body.id);
    const list = await client.get('/api/task-views');

    expect([rename.status, remove.status]).toEqual([200, 200]);
    expect(list.body).toEqual([{ ...email.body, name: 'Replies' }]);
  });

  it('refuses to rename or delete another user’s task view and leaves it unchanged', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const owner = await signUpAgent(app, '203.0.113.134');
    const other = await signUpAgent(app, '203.0.113.135');
    const create = await owner.post('/api/task-views').send({ name: 'Email' });
    const path = '/api/task-views/' + create.body.id;

    const rename = await other.patch(path + '/name').send({ name: 'Mine' });
    const remove = await other.delete(path);
    const ownerGet = await owner.get(path);

    expect([rename.status, remove.status]).toEqual([404, 404]);
    expect(ownerGet.body).toEqual(create.body);
  });

  it('rejects a task view insert for another user', async () => {
    const userId = await createTestUser();
    const otherUserId = await createTestUser();
    const database = createAppDatabaseClient();

    await expect(
      database.runAsUser({
        userId,
        run: transaction =>
          new TaskViewRepository({ databaseTransaction: transaction }).createTaskView({
            userId: otherUserId,
            name: 'Email',
            filter: { type: 'group', match: 'all', conditions: [] },
            sorts: [],
            manualOrder: [],
            limit: null,
          }),
      })
    ).rejects.toMatchObject({ cause: { code: '42501' } });
  });
});
