import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('task view API', () => {
  it('trims the name "  Email  " to "Email", starts with no filter or sort, and lists it', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/taskViews/create').send({ json: { name: '  Email  ' } });
    const list = await client.post('/rpc/taskViews/list').send({ json: {} });

    expect(create.status).toBe(200);
    expect(create.body.json).toEqual({
      id: expect.any(String),
      createdAt: expect.any(String),
      name: 'Email',
      manualOrder: [],
      limit: null,
      filter: { type: 'group', match: 'all', conditions: [] },
      sorts: [],
    });
    expect({ status: list.status, taskViews: list.body.json }).toEqual({
      status: 200,
      taskViews: [create.body.json],
    });
  });

  it('refuses a name with only spaces and leaves the list empty', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/taskViews/create').send({ json: { name: '   ' } });
    const list = await client.post('/rpc/taskViews/list').send({ json: {} });

    expect(create.status).toBe(400);
    expect(list.body.json).toEqual([]);
  });

  it('saves a nested filter and two sorts, and reads them back', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/taskViews/create').send({ json: { name: 'Email' } });
    const { id, createdAt } = create.body.json;
    const filter = {
      type: 'group',
      match: 'all',
      conditions: [
        { type: 'condition', property: 'status', operator: 'isAnyOf', value: ['ready', 'started'] },
        {
          type: 'group',
          match: 'any',
          conditions: [
            { type: 'condition', property: 'due', operator: 'isEmpty' },
            {
              type: 'condition',
              property: 'due',
              operator: 'isOnOrBefore',
              value: { daysFromToday: 0 },
            },
          ],
        },
      ],
    };
    const sorts = [
      { property: 'due', direction: 'ascending' },
      { property: 'title', direction: 'descending' },
    ];

    const update = await client.post('/rpc/taskViews/update').send({ json: { id, filter, sorts } });
    const get = await client.post('/rpc/taskViews/get').send({ json: { id } });

    expect(update.status).toBe(200);
    expect(get.body.json).toEqual({
      id,
      createdAt,
      name: 'Email',
      filter,
      sorts,
      manualOrder: [],
      limit: null,
    });
  });

  it('refuses a filter that nests 4 group levels deep and keeps the saved filter', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/taskViews/create').send({ json: { name: 'Email' } });
    const { id } = create.body.json;
    const filter = {
      type: 'group',
      match: 'all',
      conditions: [
        {
          type: 'group',
          match: 'all',
          conditions: [
            {
              type: 'group',
              match: 'all',
              conditions: [{ type: 'group', match: 'all', conditions: [] }],
            },
          ],
        },
      ],
    };

    const update = await client
      .post('/rpc/taskViews/update')
      .send({ json: { id, filter, sorts: [] } });
    const get = await client.post('/rpc/taskViews/get').send({ json: { id } });

    expect(update.status).toBe(400);
    expect(get.body.json).toEqual(create.body.json);
  });

  it('refuses a name in a filter and sort update and keeps the name "Email"', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/taskViews/create').send({ json: { name: 'Email' } });
    const { id } = create.body.json;

    const update = await client.post('/rpc/taskViews/update').send({
      json: {
        id,
        name: 'Replies',
        filter: { type: 'group', match: 'all', conditions: [] },
        sorts: [],
      },
    });
    const get = await client.post('/rpc/taskViews/get').send({ json: { id } });

    expect(update.status).toBe(400);
    expect(get.body.json).toEqual(create.body.json);
  });

  it('answers 404 for a task view that does not exist', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const id = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';

    const get = await client.post('/rpc/taskViews/get').send({ json: { id } });
    const update = await client.post('/rpc/taskViews/update').send({
      json: {
        id,
        filter: { type: 'group', match: 'all', conditions: [] },
        sorts: [],
      },
    });

    expect([get.status, update.status]).toEqual([404, 404]);
  });

  it('renames "Email" to "  Replies  " as "Replies" and keeps its filter and sort', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/taskViews/create').send({ json: { name: 'Email' } });
    const { id } = create.body.json;
    const sorts = [{ property: 'due', direction: 'ascending' }];
    const filter = { type: 'group', match: 'all', conditions: [] };
    await client.post('/rpc/taskViews/update').send({ json: { id, filter, sorts } });

    const rename = await client
      .post('/rpc/taskViews/rename')
      .send({ json: { id, name: '  Replies  ' } });
    const get = await client.post('/rpc/taskViews/get').send({ json: { id } });

    expect(rename.status).toBe(200);
    expect(get.body.json).toEqual({ ...create.body.json, name: 'Replies', sorts });
  });

  it('renames "Errands" to the name of another view, "Email", so both are named "Email"', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    await client.post('/rpc/taskViews/create').send({ json: { name: 'Email' } });
    const errands = await client.post('/rpc/taskViews/create').send({ json: { name: 'Errands' } });
    const { id } = errands.body.json;

    const rename = await client.post('/rpc/taskViews/rename').send({ json: { id, name: 'Email' } });
    const list = await client.post('/rpc/taskViews/list').send({ json: {} });

    expect(rename.status).toBe(200);
    expect(list.body.json.map((view: { name: string }) => view.name)).toEqual(['Email', 'Email']);
  });

  it('refuses to rename "Email" to only spaces and keeps the name "Email"', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/taskViews/create').send({ json: { name: 'Email' } });
    const { id } = create.body.json;

    const rename = await client.post('/rpc/taskViews/rename').send({ json: { id, name: '   ' } });
    const get = await client.post('/rpc/taskViews/get').send({ json: { id } });

    expect(rename.status).toBe(400);
    expect(get.body.json).toEqual(create.body.json);
  });

  it('deletes "Email", keeps "Errands", and answers 404 for "Email" afterward', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const email = await client.post('/rpc/taskViews/create').send({ json: { name: 'Email' } });
    const errands = await client.post('/rpc/taskViews/create').send({ json: { name: 'Errands' } });
    const { id } = email.body.json;

    const remove = await client.post('/rpc/taskViews/delete').send({ json: { id } });
    const list = await client.post('/rpc/taskViews/list').send({ json: {} });
    const get = await client.post('/rpc/taskViews/get').send({ json: { id } });
    const again = await client.post('/rpc/taskViews/delete').send({ json: { id } });

    expect({ status: remove.status, body: remove.body.json }).toEqual({ status: 200, body: {} });
    expect(list.body.json).toEqual([errands.body.json]);
    expect([get.status, again.status]).toEqual([404, 404]);
  });

  it('answers 404 to renaming a task view that does not exist', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const id = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';

    const rename = await client.post('/rpc/taskViews/rename').send({ json: { id, name: 'Email' } });

    expect(rename.status).toBe(404);
  });
});
