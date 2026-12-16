import { describe, expect, it } from 'vitest';

import {
  createTasks,
  openProjectApi,
  saveProjectTasks,
  toTaskTitles,
} from '../_fixtures/project/project-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('project API', () => {
  it('creates a project in order with no start date and no tasks, and lists it', async () => {
    const client = openProjectApi(userId);
    const create = await client
      .post('/rpc/projects/create')
      .send({ json: { name: '  Paint the bedroom  ' } });
    const list = await client.post('/rpc/projects/list').send({ json: {} });

    expect(create.status).toBe(200);
    expect(create.body.json).toEqual({
      id: expect.any(String),
      createdAt: expect.any(String),
      name: 'Paint the bedroom',
      order: 'inOrder',
      startDate: null,
      tasks: [],
    });
    expect({ status: list.status, projects: list.body.json }).toEqual({
      status: 200,
      projects: [create.body.json],
    });
  });

  it('refuses an empty name and leaves the list empty', async () => {
    const client = openProjectApi(userId);
    const create = await client.post('/rpc/projects/create').send({ json: { name: '   ' } });
    const list = await client.post('/rpc/projects/list').send({ json: {} });

    expect(create.status).toBe(400);
    expect(list.body.json).toEqual([]);
  });

  it('adds three tasks, reorders them, and reads the new order back', async () => {
    const client = openProjectApi(userId);
    const [buyPaint = '', moveFurniture = '', tapeEdges = ''] = await createTasks(client, [
      'Buy paint',
      'Move furniture',
      'Tape edges',
    ]);
    const create = await client
      .post('/rpc/projects/create')
      .send({ json: { name: 'Paint the bedroom' } });
    const project = create.body.json;

    const added = await saveProjectTasks(client, project, [buyPaint, moveFurniture, tapeEdges]);
    const reordered = await saveProjectTasks(client, project, [tapeEdges, buyPaint, moveFurniture]);
    const get = await client.post('/rpc/projects/get').send({ json: { id: project.id } });

    expect([added.status, reordered.status, get.status]).toEqual([200, 200, 200]);
    expect(toTaskTitles(added.body.json)).toEqual(['Buy paint', 'Move furniture', 'Tape edges']);
    expect(toTaskTitles(get.body.json)).toEqual(['Tape edges', 'Buy paint', 'Move furniture']);
  });

  it('saves a new name, the any order setting, and a start date', async () => {
    const client = openProjectApi(userId);
    const create = await client
      .post('/rpc/projects/create')
      .send({ json: { name: 'Paint the bedroom' } });
    const { id } = create.body.json;

    const update = await client.post('/rpc/projects/update').send({
      json: {
        id,
        name: 'Paint the guest room',
        order: 'anyOrder',
        startDate: '2026-12-20',
        tasks: [],
      },
    });
    const get = await client.post('/rpc/projects/get').send({ json: { id } });

    expect(update.status).toBe(200);
    expect(get.body.json).toEqual({
      id,
      createdAt: create.body.json.createdAt,
      name: 'Paint the guest room',
      order: 'anyOrder',
      startDate: '2026-12-20',
      tasks: [],
    });
  });

  it('refuses a recurring task and keeps the saved tasks', async () => {
    const client = openProjectApi(userId);
    const [buyPaint = ''] = await createTasks(client, ['Buy paint']);
    const water = await client.post('/rpc/tasks/create').send({ json: { title: 'Water plants' } });
    const waterStep = water.body.json.steps[0];
    const recurring = await client.post('/rpc/tasks/update').send({
      json: {
        id: water.body.json.id,
        title: 'Water plants',
        steps: [{ id: waterStep.id, title: 'Water plants', estimateSeconds: 300 }],
        due: { date: '2026-12-16', time: null },
        repeat: {
          type: 'dueDates',
          rule: { frequency: 'daily', interval: 1, skipWeekends: false },
          ends: { type: 'never' },
        },
        editEventId: null,
      },
    });
    const create = await client
      .post('/rpc/projects/create')
      .send({ json: { name: 'Paint the bedroom' } });
    const project = create.body.json;
    await saveProjectTasks(client, project, [buyPaint]);

    const refused = await saveProjectTasks(client, project, [buyPaint, water.body.json.id]);
    const get = await client.post('/rpc/projects/get').send({ json: { id: project.id } });

    expect(recurring.status).toBe(200);
    expect(refused.status).toBe(422);
    expect(refused.body.json).toMatchObject({
      code: 'UNPROCESSABLE_CONTENT',
      message: 'A recurring task cannot join a project. Remove its repeat first.',
    });
    expect(toTaskTitles(get.body.json)).toEqual(['Buy paint']);
  });

  it('refuses a task listed twice', async () => {
    const client = openProjectApi(userId);
    const [buyPaint = ''] = await createTasks(client, ['Buy paint']);
    const create = await client
      .post('/rpc/projects/create')
      .send({ json: { name: 'Paint the bedroom' } });

    const refused = await saveProjectTasks(client, create.body.json, [buyPaint, buyPaint]);

    expect(refused.status).toBe(400);
    expect(JSON.stringify(refused.body.json)).toContain('A task can be in a project only once.');
  });

  it('refuses a task that does not exist and keeps the saved tasks', async () => {
    const client = openProjectApi(userId);
    const [buyPaint = ''] = await createTasks(client, ['Buy paint']);
    const create = await client
      .post('/rpc/projects/create')
      .send({ json: { name: 'Paint the bedroom' } });
    const project = create.body.json;
    await saveProjectTasks(client, project, [buyPaint]);

    const refused = await saveProjectTasks(client, project, [
      buyPaint,
      '0b0f3c1e-5d7a-4c8e-9f2b-6a1d4e7c9b30',
    ]);
    const get = await client.post('/rpc/projects/get').send({ json: { id: project.id } });

    expect(refused.status).toBe(409);
    expect(toTaskTitles(get.body.json)).toEqual(['Buy paint']);
  });

  it('moves a task to another project and removes a task without deleting it', async () => {
    const client = openProjectApi(userId);
    const [buyPaint = '', tapeEdges = ''] = await createTasks(client, ['Buy paint', 'Tape edges']);
    const bedroom = await client
      .post('/rpc/projects/create')
      .send({ json: { name: 'Paint the bedroom' } });
    const garden = await client
      .post('/rpc/projects/create')
      .send({ json: { name: 'Garden beds' } });
    await saveProjectTasks(client, bedroom.body.json, [buyPaint, tapeEdges]);

    await saveProjectTasks(client, garden.body.json, [buyPaint]);
    await saveProjectTasks(client, bedroom.body.json, []);
    const list = await client.post('/rpc/projects/list').send({ json: {} });
    const tapeEdgesTask = await client.post('/rpc/tasks/get').send({ json: { id: tapeEdges } });

    expect(list.body.json.map(toTaskTitles)).toEqual([[], ['Buy paint']]);
    expect(tapeEdgesTask.status).toBe(200);
  });

  it('deletes a project with its tasks and records each task deletion', async () => {
    const client = openProjectApi(userId);
    const [buyPaint = '', mulch = ''] = await createTasks(client, ['Buy paint', 'Spread mulch']);
    const garden = await client
      .post('/rpc/projects/create')
      .send({ json: { name: 'Garden beds' } });
    await saveProjectTasks(client, garden.body.json, [buyPaint]);

    const deleted = await client
      .post('/rpc/projects/delete')
      .send({ json: { id: garden.body.json.id } });
    const list = await client.post('/rpc/projects/list').send({ json: {} });
    const tasks = await client.post('/rpc/tasks/list').send({ json: {} });
    const log = await client.post('/rpc/activityLog/list').send({ json: {} });
    const deletions = log.body.json.filter(
      (event: { eventType: string }) => event.eventType === 'deleted'
    );

    expect(deleted.status).toBe(200);
    expect(list.body.json).toEqual([]);
    expect(tasks.body.json.map((task: { id: string }) => task.id)).toEqual([mulch]);
    expect(deletions).toMatchObject([{ itemId: buyPaint }]);
  });

  it('refuses to get, save, or delete a project that does not exist', async () => {
    const client = openProjectApi(userId);
    const project = { id: '7c2e9a41-3b6d-4f8e-a1c5-9d0b2e4f6a83', name: 'Paint the bedroom' };

    const get = await client.post('/rpc/projects/get').send({ json: { id: project.id } });
    const update = await saveProjectTasks(client, project, []);
    const deleted = await client.post('/rpc/projects/delete').send({ json: { id: project.id } });

    expect([get.status, update.status, deleted.status]).toEqual([404, 404, 404]);
  });
});
