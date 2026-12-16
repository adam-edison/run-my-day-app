import { describe, expect, it } from 'vitest';

import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import { createAppDatabaseClient } from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { toProjectUpdate } from '../_fixtures/project/project-api';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';
import { ProjectRepository } from '../../src/project/project.repository';

describe('projects with PostgreSQL', () => {
  it('saves three tasks, reorders them, and reads the new order back', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.140');
    const buyPaint = await client.post('/api/tasks').send({ title: 'Buy paint' });
    const moveFurniture = await client.post('/api/tasks').send({ title: 'Move furniture' });
    const tapeEdges = await client.post('/api/tasks').send({ title: 'Tape edges' });
    const create = await client.post('/api/projects').send({ name: 'Paint the bedroom' });
    const path = '/api/projects/' + create.body.id;
    const ids = [buyPaint.body.id, moveFurniture.body.id, tapeEdges.body.id];

    await client.patch(path).send(toProjectUpdate('Paint the bedroom', ids));
    const reordered = await client
      .patch(path)
      .send({ ...toProjectUpdate('Paint the bedroom', [...ids].reverse()), order: 'anyOrder' });
    const list = await client.get('/api/projects');

    expect(reordered.status).toBe(200);
    expect(list.body).toEqual([
      {
        id: create.body.id,
        createdAt: create.body.createdAt,
        name: 'Paint the bedroom',
        order: 'anyOrder',
        startDate: null,
        tasks: [tapeEdges.body, moveFurniture.body, buyPaint.body],
      },
    ]);
  });

  it('refuses another user’s project and another user’s task, and leaves the project unchanged', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const owner = await signUpAgent(app, '203.0.113.141');
    const other = await signUpAgent(app, '203.0.113.142');
    const otherTask = await other.post('/api/tasks').send({ title: 'Prep slides' });
    const create = await owner.post('/api/projects').send({ name: 'Paint the bedroom' });
    const path = '/api/projects/' + create.body.id;

    const get = await other.get(path);
    const update = await other.patch(path).send(toProjectUpdate('Taken over', []));
    const deleted = await other.delete(path);
    const takenTask = await owner
      .patch(path)
      .send(toProjectUpdate('Paint the bedroom', [otherTask.body.id]));
    const ownerGet = await owner.get(path);

    expect([get.status, update.status, deleted.status, takenTask.status]).toEqual([
      404, 404, 404, 409,
    ]);
    expect(ownerGet.body).toEqual(create.body);
  });

  it('moves a task between projects and drops a deleted task, keeping the order', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.143');
    const buyPaint = await client.post('/api/tasks').send({ title: 'Buy paint' });
    const moveFurniture = await client.post('/api/tasks').send({ title: 'Move furniture' });
    const tapeEdges = await client.post('/api/tasks').send({ title: 'Tape edges' });
    const bedroom = await client.post('/api/projects').send({ name: 'Paint the bedroom' });
    const garden = await client.post('/api/projects').send({ name: 'Garden beds' });
    const bedroomPath = '/api/projects/' + bedroom.body.id;
    const ids = [buyPaint.body.id, moveFurniture.body.id, tapeEdges.body.id];
    await client.patch(bedroomPath).send(toProjectUpdate('Paint the bedroom', ids));

    const moved = await client
      .patch('/api/projects/' + garden.body.id)
      .send(toProjectUpdate('Garden beds', [buyPaint.body.id]));
    const deleted = await client.delete('/api/tasks/' + moveFurniture.body.id);
    const list = await client.get('/api/projects');
    const resaved = await client
      .patch(bedroomPath)
      .send(toProjectUpdate('Paint the bedroom', [tapeEdges.body.id]));

    expect([moved.status, deleted.status, resaved.status]).toEqual([200, 200, 200]);
    expect(list.body.map((project: { tasks: unknown[] }) => project.tasks)).toEqual([
      [tapeEdges.body],
      [buyPaint.body],
    ]);
  });

  it('deletes a project with its tasks and keeps other tasks', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.144');
    const buyPaint = await client.post('/api/tasks').send({ title: 'Buy paint' });
    const mulch = await client.post('/api/tasks').send({ title: 'Spread mulch' });
    const create = await client.post('/api/projects').send({ name: 'Paint the bedroom' });
    const path = '/api/projects/' + create.body.id;
    await client.patch(path).send(toProjectUpdate('Paint the bedroom', [buyPaint.body.id]));

    const deleted = await client.delete(path);
    const projects = await client.get('/api/projects');
    const tasks = await client.get('/api/tasks');

    expect(deleted.status).toBe(200);
    expect(projects.body).toEqual([]);
    expect(tasks.body).toEqual([mulch.body]);
  });

  it('rejects a project insert for another user', async () => {
    const userId = await createTestUser();
    const otherUserId = await createTestUser();
    const database = createAppDatabaseClient();

    await expect(
      database.runAsUser({
        userId,
        run: transaction =>
          new ProjectRepository({ databaseTransaction: transaction }).createProject({
            userId: otherUserId,
            name: 'Paint the bedroom',
          }),
      })
    ).rejects.toMatchObject({ cause: { code: '42501' } });
  });
});
