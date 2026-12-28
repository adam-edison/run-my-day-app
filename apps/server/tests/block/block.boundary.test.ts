import { describe, expect, it } from 'vitest';

import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

const homeView = {
  name: 'Home',
  filter: {
    type: 'group',
    match: 'all',
    conditions: [{ type: 'condition', property: 'title', operator: 'contains', value: 'Home' }],
  },
  sorts: [],
};

describe('blocks with PostgreSQL', () => {
  it('saves a routine, a view with a limit, and All tasks, and reads them back in a new order', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.190');
    const routine = await client.post('/api/routines').send({ name: 'Weekday cleaning' });
    const view = await client.post('/api/task-views').send(homeView);
    const create = await client.post('/api/blocks').send({ name: 'Housework' });
    const path = '/api/blocks/' + create.body.id;
    const cleaning = {
      id: 'b1b2c3d4-0000-4000-8000-000000000001',
      routineId: routine.body.id,
    };
    const home = {
      id: 'b1b2c3d4-0000-4000-8000-000000000002',
      taskViewId: view.body.id,
      limit: { unit: 'minutes', count: 30 },
    };
    const allTasks = {
      id: 'b1b2c3d4-0000-4000-8000-000000000003',
      taskViewId: null,
      limit: null,
    };

    await client.patch(path).send({
      bufferMinutes: 10,
      isRepeating: true,
      entryChanges: { added: [cleaning, home, allTasks], changed: [], deletedIds: [] },
    });
    const reordered = await client.patch(path).send({
      entryChanges: {
        added: [],
        changed: [],
        deletedIds: [],
        order: { ids: [allTasks.id, cleaning.id, home.id], isReordered: true },
      },
    });
    const list = await client.get('/api/blocks');

    expect(reordered.status).toBe(200);
    expect(list.body).toEqual([
      {
        id: create.body.id,
        createdAt: create.body.createdAt,
        name: 'Housework',
        isArchived: false,
        bufferMinutes: 10,
        isRepeating: true,
        entries: [allTasks, cleaning, home],
      },
    ]);
  });

  it('takes a deleted view out of the block, and ignores the view when it is added again', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.191');
    const view = await client.post('/api/task-views').send(homeView);
    const create = await client.post('/api/blocks').send({ name: 'Housework' });
    const path = '/api/blocks/' + create.body.id;
    const home = {
      id: 'b1b2c3d4-0000-4000-8000-000000000011',
      taskViewId: view.body.id,
      limit: null,
    };
    const allTasks = {
      id: 'b1b2c3d4-0000-4000-8000-000000000012',
      taskViewId: null,
      limit: null,
    };
    const again = { ...home, id: 'b1b2c3d4-0000-4000-8000-000000000013' };
    await client
      .patch(path)
      .send({ entryChanges: { added: [home, allTasks], changed: [], deletedIds: [] } });

    await client.delete('/api/task-views/' + view.body.id);
    const afterDelete = await client.get(path);
    const afterAdd = await client
      .patch(path)
      .send({ entryChanges: { added: [again], changed: [], deletedIds: [] } });

    expect(afterDelete.body.entries).toEqual([allTasks]);
    expect(afterAdd.status).toBe(200);
    expect(afterAdd.body.entries).toEqual([allTasks]);
  });

  it('keeps one block when two devices add "Morning" and "morning" at the same time', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.192');

    const results = await Promise.all(
      ['Morning', 'morning'].map(name => client.post('/api/blocks').send({ name }))
    );
    const list = await client.get('/api/blocks');

    expect(results.map(result => result.status).sort()).toEqual([200, 409]);
    expect(list.body).toHaveLength(1);
  });

  it('refuses to read, change, archive, or restore the block of another user', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const owner = await signUpAgent(app, '203.0.113.193');
    const other = await signUpAgent(app, '203.0.113.194');
    const create = await owner.post('/api/blocks').send({ name: 'Morning' });
    const path = '/api/blocks/' + create.body.id;

    const get = await other.get(path);
    const update = await other.patch(path).send({ name: 'Taken over' });
    const archive = await other.post(path + '/archive').send({});
    const restore = await other.post(path + '/restore').send({});
    const otherList = await other.get('/api/blocks');
    const ownerGet = await owner.get(path);

    expect([get.status, update.status, archive.status, restore.status]).toEqual([
      404, 404, 404, 404,
    ]);
    expect(otherList.body).toEqual([]);
    expect(ownerGet.body).toEqual(create.body);
  });

  it("leaves out another user's routine that is added to a block", async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const owner = await signUpAgent(app, '203.0.113.195');
    const other = await signUpAgent(app, '203.0.113.196');
    const routine = await owner.post('/api/routines').send({ name: 'Weekday cleaning' });
    const create = await other.post('/api/blocks').send({ name: 'Housework' });
    const entry = {
      id: 'b1b2c3d4-0000-4000-8000-000000000021',
      routineId: routine.body.id,
    };

    const update = await other
      .patch('/api/blocks/' + create.body.id)
      .send({ entryChanges: { added: [entry], changed: [], deletedIds: [] } });

    expect(update.status).toBe(200);
    expect(update.body.entries).toEqual([]);
  });
});
