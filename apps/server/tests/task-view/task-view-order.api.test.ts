import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const payRentId = '1a6a5c1e-0000-4000-8000-000000000001';
const buyMilkId = '1a6a5c1e-0000-4000-8000-000000000002';
const fixSinkId = '1a6a5c1e-0000-4000-8000-000000000003';

describe('manual order of a task view in the API', () => {
  it('saves a new order, and adds a joined task last without moving a placed one', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/taskViews/create').send({ json: { name: 'Errands' } });
    const { id } = create.body.json;

    const save = await client
      .post('/rpc/taskViews/saveManualOrder')
      .send({ json: { id, taskIds: [buyMilkId, payRentId] } });
    const add = await client
      .post('/rpc/taskViews/addToManualOrder')
      .send({ json: { id, taskIds: [payRentId, fixSinkId] } });

    expect(save.body.json.manualOrder).toEqual([buyMilkId, payRentId]);
    expect(add.body.json.manualOrder).toEqual([buyMilkId, payRentId, fixSinkId]);
  });

  it('refuses an order with a task twice or with an ID that is not a UUID, and keeps the saved order', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/taskViews/create').send({ json: { name: 'Errands' } });
    const { id } = create.body.json;

    const twice = await client
      .post('/rpc/taskViews/saveManualOrder')
      .send({ json: { id, taskIds: [payRentId, payRentId] } });
    const invalid = await client
      .post('/rpc/taskViews/addToManualOrder')
      .send({ json: { id, taskIds: ['pay-rent'] } });
    const get = await client.post('/rpc/taskViews/get').send({ json: { id } });

    expect([twice.status, invalid.status]).toEqual([400, 400]);
    expect(get.body.json.manualOrder).toEqual([]);
  });

  it('answers 404 to an order for a task view that does not exist', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const id = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';

    const save = await client
      .post('/rpc/taskViews/saveManualOrder')
      .send({ json: { id, taskIds: [payRentId] } });
    const add = await client
      .post('/rpc/taskViews/addToManualOrder')
      .send({ json: { id, taskIds: [payRentId] } });

    expect([save.status, add.status]).toEqual([404, 404]);
  });
});
