import { describe, expect, it } from 'vitest';

import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

const homeId = 'b1b2c3d4-0000-4000-8000-000000000001';
const gardenId = 'b1b2c3d4-0000-4000-8000-000000000002';
const callsId = 'b1b2c3d4-0000-4000-8000-000000000003';
const workId = 'b1b2c3d4-0000-4000-8000-000000000004';

describe('categories and tags with PostgreSQL', () => {
  it('saves a category and nested tags, moves one, and reads each value and the new order back', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.200');
    const tag = { kind: 'tag', color: 'green' };
    const work = { kind: 'category', name: 'Work', color: 'blue', operationId: workId };

    await client.post('/api/labels').send(work);
    await client.post('/api/labels').send({ ...tag, name: 'Home', operationId: homeId });
    await client.post('/api/labels').send({ ...tag, name: 'Calls', operationId: callsId });
    const garden = { ...tag, name: 'Garden', parentId: homeId, operationId: gardenId };
    await client.post('/api/labels').send(garden);
    const moved = await client
      .post('/api/labels/' + callsId + '/move')
      .send({ parentId: null, afterId: null });
    const list = await client.get('/api/labels');

    const createdAt = expect.any(String);
    expect(moved.status).toBe(200);
    expect(list.body).toEqual([
      { id: workId, kind: 'category', createdAt, name: 'Work', color: 'blue', parentId: null },
      { ...tag, id: callsId, createdAt, name: 'Calls', parentId: null },
      { ...tag, id: homeId, createdAt, name: 'Home', parentId: null },
      { ...tag, id: gardenId, createdAt, name: 'Garden', parentId: homeId },
    ]);
  });

  it('saves the category and the tags of a task, and takes them away when they are deleted', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.201');
    const work = { kind: 'category', name: 'Work', color: 'blue' };
    const calls = { kind: 'tag', name: 'Calls', color: 'red' };
    const workLabelId = 'b1b2c3d4-0000-4000-8000-000000000011';
    const callsLabelId = 'b1b2c3d4-0000-4000-8000-000000000012';
    await client.post('/api/labels').send({ ...work, operationId: workLabelId });
    await client.post('/api/labels').send({ ...calls, operationId: callsLabelId });
    const created = await client
      .post('/api/tasks')
      .send({ title: 'Call the bank', categoryId: workLabelId, tagIds: [callsLabelId] });
    const path = '/api/tasks/' + created.body.id;

    const before = await client.get(path);
    await client.delete('/api/labels/' + workLabelId);
    await client.delete('/api/labels/' + callsLabelId);
    const after = await client.get(path);

    expect(before.body).toMatchObject({ categoryId: workLabelId, tagIds: [callsLabelId] });
    expect(after.body).toMatchObject({ categoryId: null, tagIds: [] });
  });

  it('joins the tag Calls of two devices, and gives both tasks and the task view the one tag', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.202');
    const laptopId = 'b1b2c3d4-0000-4000-8000-000000000021';
    const phoneId = 'b1b2c3d4-0000-4000-8000-000000000022';
    const calls = { kind: 'tag', name: 'Calls', color: 'red' };
    await client.post('/api/labels').send({ ...calls, operationId: laptopId });
    await client.post('/api/tasks').send({ title: 'Call bank', tagIds: [laptopId] });

    await client.post('/api/labels').send({ ...calls, color: 'blue', operationId: phoneId });
    await client.post('/api/tasks').send({ title: 'Call the dentist', tagIds: [phoneId] });
    const condition = { type: 'condition', property: 'tags', operator: 'isAnyOf' };
    const view = await client.post('/api/task-views').send({
      name: 'Calls',
      filter: { type: 'group', match: 'all', conditions: [{ ...condition, value: [phoneId] }] },
    });
    const labels = await client.get('/api/labels');
    const tasks = await client.get('/api/tasks');

    expect(labels.body).toEqual([expect.objectContaining({ id: laptopId, color: 'red' })]);
    expect(tasks.body).toEqual([
      expect.objectContaining({ title: 'Call bank', tagIds: [laptopId] }),
      expect.objectContaining({ title: 'Call the dentist', tagIds: [laptopId] }),
    ]);
    expect(view.body.filter.conditions).toEqual([{ ...condition, value: [laptopId] }]);
  });

  it('joins Home/Garden/Watering with the older Home/Watering when Garden is deleted, and gives both tasks Home/Watering', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.206');
    const tag = { kind: 'tag', color: 'green' };
    const home = 'b1b2c3d4-0000-4000-8000-000000000051';
    const homeWatering = 'b1b2c3d4-0000-4000-8000-000000000052';
    const garden = 'b1b2c3d4-0000-4000-8000-000000000053';
    const gardenWatering = 'b1b2c3d4-0000-4000-8000-000000000054';
    const labels = [
      { ...tag, name: 'Home', operationId: home },
      { ...tag, name: 'Watering', operationId: homeWatering, parentId: home },
      { ...tag, name: 'Garden', operationId: garden, parentId: home },
      { ...tag, name: 'Watering', operationId: gardenWatering, parentId: garden },
    ];
    for (const label of labels) {
      await client.post('/api/labels').send(label);
    }
    const tagIds = [garden, gardenWatering];
    await client.post('/api/tasks').send({ title: 'Water plants', tagIds });
    await client.post('/api/tasks').send({ title: 'Fix gate', tagIds: [homeWatering] });

    const deleted = await client.delete('/api/labels/' + garden);
    const list = await client.get('/api/labels');
    const tasks = await client.get('/api/tasks');

    expect(deleted.status).toBe(200);
    expect(list.body).toEqual([
      expect.objectContaining({ id: home, parentId: null }),
      expect.objectContaining({ id: homeWatering, parentId: home }),
    ]);
    expect(tasks.body).toEqual([
      expect.objectContaining({ title: 'Water plants', tagIds: [homeWatering] }),
      expect.objectContaining({ title: 'Fix gate', tagIds: [homeWatering] }),
    ]);
  });

  it('joins Work/Calls and its nested Bank with the older Calls and its Bank when Work is deleted', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.207');
    const tag = { kind: 'tag', color: 'green' };
    const calls = 'b1b2c3d4-0000-4000-8000-000000000061';
    const bank = 'b1b2c3d4-0000-4000-8000-000000000062';
    const work = 'b1b2c3d4-0000-4000-8000-000000000063';
    const workCalls = 'b1b2c3d4-0000-4000-8000-000000000064';
    const workBank = 'b1b2c3d4-0000-4000-8000-000000000065';
    const labels = [
      { ...tag, name: 'Calls', operationId: calls },
      { ...tag, name: 'Bank', operationId: bank, parentId: calls },
      { ...tag, name: 'Work', operationId: work },
      { ...tag, name: 'Calls', operationId: workCalls, parentId: work },
      { ...tag, name: 'Bank', operationId: workBank, parentId: workCalls },
    ];
    for (const label of labels) {
      await client.post('/api/labels').send(label);
    }

    const deleted = await client.delete('/api/labels/' + work);
    const list = await client.get('/api/labels');

    expect(deleted.status).toBe(200);
    expect(list.body).toEqual([
      expect.objectContaining({ id: calls, parentId: null }),
      expect.objectContaining({ id: bank, parentId: calls }),
    ]);
  });

  it('refuses to change a tag of another user, and gives a task no tag of another user', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const owner = await signUpAgent(app, '203.0.113.203');
    const other = await signUpAgent(app, '203.0.113.204');
    const callsLabelId = 'b1b2c3d4-0000-4000-8000-000000000031';
    const calls = { kind: 'tag', name: 'Calls', color: 'red', operationId: callsLabelId };
    await owner.post('/api/labels').send(calls);
    const path = '/api/labels/' + callsLabelId;

    const update = await other.patch(path).send({ name: 'Taken over' });
    const move = await other.post(path + '/move').send({ parentId: null, afterId: null });
    const remove = await other.delete(path);
    const task = await other
      .post('/api/tasks')
      .send({ title: 'Call the bank', tagIds: [callsLabelId] });
    const otherList = await other.get('/api/labels');
    const ownerList = await owner.get('/api/labels');

    expect([update.status, move.status, remove.status]).toEqual([404, 404, 404]);
    expect(task.body.tagIds).toEqual([]);
    expect(otherList.body).toEqual([]);
    expect(ownerList.body).toEqual([expect.objectContaining({ name: 'Calls' })]);
  });

  it('keeps both tags when two devices add one at the same time', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.205');
    const calls = {
      kind: 'tag',
      name: 'Calls',
      color: 'red',
      operationId: 'b1b2c3d4-0000-4000-8000-000000000041',
    };
    const town = { ...calls, name: 'Town', operationId: 'b1b2c3d4-0000-4000-8000-000000000042' };

    await Promise.all([calls, town].map(label => client.post('/api/labels').send(label)));
    const list = await client.get('/api/labels');

    expect(list.body.map(({ name }: { name: string }) => name).sort()).toEqual(['Calls', 'Town']);
  });
});
