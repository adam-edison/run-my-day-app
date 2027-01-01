import { describe, expect, it } from 'vitest';

import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

const payRentId = '1a6a5c1e-0000-4000-8000-000000000001';
const buyMilkId = '1a6a5c1e-0000-4000-8000-000000000002';
const fixSinkId = '1a6a5c1e-0000-4000-8000-000000000003';

describe('manual order of a task view with PostgreSQL', () => {
  it('ignores a repeated order that arrives after a newer one, and adds only the joined task', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.136');
    const create = await client.post('/api/task-views').send({ name: 'Errands' });
    const path = `/api/task-views/${create.body.id}/manual-order`;
    const first = {
      taskIds: [payRentId, buyMilkId],
      changeId: '3c2b1a0f-0000-4000-8000-000000000001',
    };
    const newer = {
      taskIds: [buyMilkId, payRentId],
      changeId: '3c2b1a0f-0000-4000-8000-000000000002',
    };

    await client.put(path).send(first);
    await client.put(path).send(newer);
    const repeated = await client.put(path).send(first);
    const add = await client.post(path).send({ taskIds: [payRentId, fixSinkId] });
    const list = await client.get('/api/task-views');

    expect([repeated.status, add.status]).toEqual([200, 200]);
    expect(repeated.body.manualOrder).toEqual([buyMilkId, payRentId]);
    expect(list.body).toEqual([{ ...create.body, manualOrder: [buyMilkId, payRentId, fixSinkId] }]);
  });

  it('creates the manual view "Errands" once with the ID from the device, and not again after its deletion', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.137');
    const operationId = '4d3c2b1a-0000-4000-8000-000000000001';
    const view = {
      name: 'Errands',
      filter: { type: 'group', match: 'all', conditions: [] },
      sorts: [{ property: 'manual', direction: 'ascending' }],
      manualOrder: [payRentId, buyMilkId],
    };

    const create = await client.post('/api/task-views').send({ ...view, operationId });
    const again = await client.post('/api/task-views').send({ ...view, operationId });
    const list = await client.get('/api/task-views');
    await client.delete(`/api/task-views/${operationId}`);
    const afterDeletion = await client.post('/api/task-views').send({ ...view, operationId });
    const listAfterDeletion = await client.get('/api/task-views');

    expect(create.body).toEqual({
      ...view,
      id: operationId,
      limit: null,
      createdAt: expect.any(String),
    });
    expect(again.body).toEqual(create.body);
    expect(list.body).toEqual([create.body]);
    expect(afterDeletion.status).toBe(404);
    expect(listAfterDeletion.body).toEqual([]);
  });

  it('refuses to change the order of another user’s task view', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const owner = await signUpAgent(app, '203.0.113.138');
    const other = await signUpAgent(app, '203.0.113.139');
    const create = await owner.post('/api/task-views').send({ name: 'Errands' });
    const path = `/api/task-views/${create.body.id}/manual-order`;

    const save = await other.put(path).send({ taskIds: [payRentId] });
    const add = await other.post(path).send({ taskIds: [payRentId] });
    const list = await owner.get('/api/task-views');

    expect([save.status, add.status]).toEqual([404, 404]);
    expect(list.body).toEqual([create.body]);
  });
});
